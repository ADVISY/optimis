import { useState, useCallback, useRef, useEffect } from "react";
import { useOtpVerification } from "@/hooks/useOtpVerification";

interface OtpFormFlowOptions {
  onOtpVerified: () => Promise<void> | void;
  getPhone: () => string;
}

/**
 * Manages the lead form continuation point with SMS OTP verification.
 */
export function useOtpFormFlow({ onOtpVerified, getPhone }: OtpFormFlowOptions) {
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [pendingPhone, setPendingPhone] = useState("");
  const otp = useOtpVerification();
  // Numéro déjà confirmé : si l'envoi du lead échoue, pas de second SMS.
  const verifiedPhoneRef = useRef("");
  // Dernier SMS demandé : évite un doublon quand l'envoi automatique et le clic
  // sur le bouton se suivent (« Renvoyer » reste disponible dans la fenêtre).
  const lastSendRef = useRef({ phone: "", at: 0 });

  const onOtpVerifiedRef = useRef(onOtpVerified);
  const getPhoneRef = useRef(getPhone);
  useEffect(() => { onOtpVerifiedRef.current = onOtpVerified; }, [onOtpVerified]);
  useEffect(() => { getPhoneRef.current = getPhone; }, [getPhone]);

  const startOtpFlow = useCallback(async () => {
    const phone = getPhoneRef.current().trim();
    if (phone && phone === verifiedPhoneRef.current) {
      await onOtpVerifiedRef.current();
      return;
    }
    const last = lastSendRef.current;
    if (phone && phone === last.phone && Date.now() - last.at < 30_000) {
      if (pendingPhone === phone && otp.phoneLastDigits) setShowOtpModal(true);
      return;
    }
    lastSendRef.current = { phone, at: Date.now() };
    setPendingPhone(phone);
    const sent = await otp.sendOtp(phone);
    if (sent) {
      setShowOtpModal(true);
    } else {
      lastSendRef.current = { phone: "", at: 0 };
    }
  }, [otp, pendingPhone]);

  const handleVerify = useCallback(async (code: string) => {
    const success = await otp.verifyOtp(code);
    if (success) {
      setShowOtpModal(false);
      verifiedPhoneRef.current = pendingPhone;
      sessionStorage.setItem("phone_verified", "true");
      await onOtpVerifiedRef.current();
    }
  }, [otp, pendingPhone]);

  const handleResend = useCallback(async () => {
    await otp.sendOtp(pendingPhone);
  }, [otp, pendingPhone]);

  const handleModifyPhone = useCallback(() => {
    lastSendRef.current = { phone: "", at: 0 };
    setShowOtpModal(false);
    otp.resetOtp();
  }, [otp]);

  const handleClose = useCallback(() => {
    setShowOtpModal(false);
  }, []);

  const otpModalProps = {
    open: showOtpModal,
    phone: pendingPhone,
    phoneLastDigits: otp.phoneLastDigits,
    isSending: otp.isSending,
    isVerifying: otp.isVerifying,
    error: otp.error,
    remainingAttempts: otp.remainingAttempts,
    onVerify: handleVerify,
    onResend: handleResend,
    onModifyPhone: handleModifyPhone,
    onClose: handleClose,
  };

  return {
    showOtpModal,
    startOtpFlow,
    otpModalProps,
    isOtpSending: otp.isSending,
  };
}
