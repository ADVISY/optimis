import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useLocalizedPath } from "@/hooks/useLocalizedPath";
import { useTranslation } from "react-i18next";
import FormContainer from "@/components/forms/FormContainer";
import FormStep from "@/components/forms/FormStep";
import FormNavigation from "@/components/forms/FormNavigation";
import FormFieldWrapper from "@/components/forms/FormField";
import { useMultiStepForm } from "@/hooks/useMultiStepForm";
import { useLeadSubmission } from "@/hooks/useLeadSubmission";
import { useFormValidation } from "@/hooks/useFormValidation";
import { useAutoAdvance } from "@/hooks/useAutoAdvance";
import { useOtpFormFlow } from "@/hooks/useOtpFormFlow";
import SmsVerificationModal from "@/components/forms/SmsVerificationModal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PhoneInputCH } from "@/components/forms/PhoneInputCH";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Lock, User, Phone, Info, ArrowLeft, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface LppFormData {
  workedInSwitzerland: string;
  objective: string;
  situation: string;
  yearsWorked: string;
  birthDate: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

const TOTAL_STEPS = 8;

const LppForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { localizedPath } = useLocalizedPath();
  const { attemptedNext, markAttempted, resetAttempted, formatSwissPhone, isValidEmail, isValidPhone, getContactErrors, getIdentityErrors, showValidationToast } = useFormValidation();

  const initialData: LppFormData = {
    workedInSwitzerland: "",
    objective: "",
    situation: "",
    yearsWorked: "",
    birthDate: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  };

  const { submitLead, isSubmitting } = useLeadSubmission({
    formType: "lpp-libre-passage",
  });

  const {
    currentStep,
    formData,
    isLastStep,
    updateFormData,
    nextStep,
    previousStep,
  } = useMultiStepForm({
    initialData,
    totalSteps: TOTAL_STEPS,
    onSubmit: async (data) => {
      await submitLead(data as unknown as Record<string, unknown>);
    },
  });

  const performSubmit = useCallback(async () => {
    await submitLead(formData as unknown as Record<string, unknown>);
    try {
      sessionStorage.setItem(
        "lpp_estimate_input",
        JSON.stringify({
          yearsWorked: formData.yearsWorked,
          situation: formData.situation,
          objective: formData.objective,
        })
      );
    } catch {}
    window.location.assign(localizedPath("/merci-lpp"));
  }, [formData, submitLead, navigate, localizedPath]);

  const { startOtpFlow, otpModalProps } = useOtpFormFlow({
    onOtpVerified: performSubmit,
    getPhone: () => formData.phone,
  });

  const handleSubmit = async () => {
    await startOtpFlow();
  };

  const isValidDate = (d: string) => /^\d{2}\/\d{2}\/\d{4}$/.test(d);

  // Score de potentiel qualitatif (JAMAIS de montant -> FINMA).
  const computePotential = (): "high" | "medium" | "low" => {
    let score = 0;
    if (formData.yearsWorked === "30-plus") score += 3;
    else if (formData.yearsWorked === "20-plus") score += 2;
    else if (formData.yearsWorked === "10-plus") score += 1;
    if (["self-employed", "unemployed", "other"].includes(formData.situation)) score += 1;
    if (formData.objective === "find") score += 1;
    return score >= 3 ? "high" : score >= 1 ? "medium" : "low";
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1: return formData.workedInSwitzerland === "yes";
      case 2: return formData.objective !== "";
      case 3: return formData.situation !== "";
      case 4: return formData.yearsWorked !== "";
      case 5: return true; // Resultat instantane (pas de saisie)
      case 6: return isValidDate(formData.birthDate);
      case 7: return formData.firstName.trim() !== "" && formData.lastName.trim() !== "";
      case 8: return isValidEmail(formData.email) && isValidPhone(formData.phone);
      default: return true;
    }
  };

  const getStepErrors = (step: number): Record<string, string> => {
    if (step === 7) return getIdentityErrors(formData.firstName, formData.lastName);
    if (step === 8) return getContactErrors(formData.email, formData.phone);
    return {};
  };

  const canProceed = validateStep(currentStep);
  const { notify, notifyDelayed, notifyDelayedLong } = useAutoAdvance(currentStep, nextStep, canProceed, isLastStep, handleSubmit);
  const stepErrors = attemptedNext ? getStepErrors(currentStep) : {};

  const handleNext = () => {
    markAttempted();
    if (!canProceed) {
      showValidationToast();
      return;
    }
    resetAttempted();
    if (isLastStep) {
      handleSubmit();
    } else {
      nextStep();
    }
  };


  const workedOptions = [
    { value: "yes", label: t("forms.lpp.worked.yes") },
    { value: "no", label: t("forms.lpp.worked.no") },
  ];

  const objectiveOptions = [
    { value: "find", label: t("forms.lpp.objectives.find") },
    { value: "consolidate", label: t("forms.lpp.objectives.consolidate") },
  ];

  const situationOptions = [
    { value: "employed", label: t("forms.lpp.situations.employed") },
    { value: "self-employed", label: t("forms.lpp.situations.selfEmployed") },
    { value: "unemployed", label: t("forms.lpp.situations.unemployed") },
    { value: "other", label: t("forms.lpp.situations.other") },
  ];

  const yearsOptions = [
    { value: "less-10", label: t("forms.lpp.years.less10") },
    { value: "10-plus", label: t("forms.lpp.years.plus10") },
    { value: "20-plus", label: t("forms.lpp.years.plus20") },
    { value: "30-plus", label: t("forms.lpp.years.plus30") },
  ];

  // Sortie du formulaire : n'a jamais travaillé en Suisse → non éligible.
  if (formData.workedInSwitzerland === "no") {
    return (
      <div className="relative mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col items-center justify-center py-8 text-center animate-fade-in md:py-12">
        <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 md:mb-6 md:h-20 md:w-20">
          <Info className="h-7 w-7 text-amber-600 md:h-10 md:w-10" />
        </div>
        <h2 className="mb-3 font-heading text-xl font-black text-emerald-950 md:text-3xl">
          {t("forms.lpp.ineligibleTitle")}
        </h2>
        <p className="mb-6 max-w-md text-sm leading-snug text-emerald-800/80 md:mb-8 md:text-lg">
          {t("forms.lpp.ineligibleText")}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => updateFormData({ workedInSwitzerland: "" })}
          className="h-12 gap-2 border-2 border-emerald-300 bg-emerald-50 px-6 font-semibold text-emerald-800 transition-all hover:border-emerald-400 hover:bg-emerald-100 md:h-14"
        >
          <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
          {t("forms.lpp.ineligibleBack")}
        </Button>
      </div>
    );
  }

  return (
    <>
    <FormContainer
      title={t("forms.lpp.title")}
      description={t("forms.lpp.description")}
      currentStep={currentStep}
      totalSteps={TOTAL_STEPS}
      clientName={formData.firstName}
      product="lpp"
      guideMessages={["30 secondes, et tu sais si de l'argent t'attend."]}
      navigation={
        <FormNavigation
          currentStep={currentStep}
          totalSteps={TOTAL_STEPS}
          onPrevious={previousStep}
          onNext={handleNext}
          isSubmitting={isSubmitting}
          isLastStep={isLastStep}
          canProceed={canProceed}
        />
      }
    >
      {/* Step 1: Eligibility — a déjà travaillé en Suisse ? */}
      <FormStep isActive={currentStep === 1}>
        <div className="space-y-2 md:space-y-3">
          <p className="text-xs md:text-base font-medium text-foreground mb-1.5 md:mb-3">{t("forms.lpp.workedQuestion")}</p>
          <RadioGroup
            value={formData.workedInSwitzerland}
            onValueChange={(value) => { updateFormData({ workedInSwitzerland: value }); if (value === "yes") notify(); }}
            className="space-y-2 md:space-y-3"
          >
            {workedOptions.map((option) => (
              <label
                key={option.value}
                htmlFor={`worked-${option.value}`}
                className={cn(
                  "flex items-center space-x-3 p-2.5 border-2 rounded-xl cursor-pointer transition-all",
                  formData.workedInSwitzerland === option.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                <RadioGroupItem value={option.value} id={`worked-${option.value}`} />
                <Label htmlFor={`worked-${option.value}`} className="text-sm md:text-base cursor-pointer flex-1">{option.label}</Label>
              </label>
            ))}
          </RadioGroup>
        </div>
      </FormStep>

      {/* Step 2: Objective */}
      <FormStep isActive={currentStep === 2}>
        <div className="space-y-2 md:space-y-3">
          <p className="text-xs md:text-base font-medium text-foreground mb-1.5 md:mb-3">{t("forms.lpp.objectiveQuestion")}</p>
          <RadioGroup
            value={formData.objective}
            onValueChange={(value) => { updateFormData({ objective: value }); notify(); }}
            className="space-y-2 md:space-y-3"
          >
            {objectiveOptions.map((option) => (
              <label
                key={option.value}
                htmlFor={`objective-${option.value}`}
                className={cn(
                  "flex items-center space-x-3 p-2.5 border-2 rounded-xl cursor-pointer transition-all",
                  formData.objective === option.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                <RadioGroupItem value={option.value} id={`objective-${option.value}`} />
                <Label htmlFor={`objective-${option.value}`} className="text-sm md:text-base cursor-pointer flex-1">{option.label}</Label>
              </label>
            ))}
          </RadioGroup>
        </div>
      </FormStep>

      {/* Step 3: Situation */}
      <FormStep isActive={currentStep === 3}>
        <div className="space-y-2 md:space-y-3">
          <p className="text-xs md:text-base font-medium text-foreground mb-1.5 md:mb-3">{t("forms.lpp.situationQuestion")}</p>
          <RadioGroup
            value={formData.situation}
            onValueChange={(value) => { updateFormData({ situation: value }); notify(); }}
            className="space-y-2 md:space-y-3"
          >
            {situationOptions.map((option) => (
              <label
                key={option.value}
                htmlFor={`situation-${option.value}`}
                className={cn(
                  "flex items-center space-x-3 p-2.5 border-2 rounded-xl cursor-pointer transition-all",
                  formData.situation === option.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                <RadioGroupItem value={option.value} id={`situation-${option.value}`} />
                <Label htmlFor={`situation-${option.value}`} className="text-sm md:text-base cursor-pointer flex-1">{option.label}</Label>
              </label>
            ))}
          </RadioGroup>
        </div>
      </FormStep>

      {/* Step 4: Years worked */}
      <FormStep isActive={currentStep === 4}>
        <div className="space-y-2 md:space-y-3">
          <p className="text-xs md:text-base font-medium text-foreground mb-1.5 md:mb-3">{t("forms.lpp.yearsQuestion")}</p>
          <RadioGroup
            value={formData.yearsWorked}
            onValueChange={(value) => { updateFormData({ yearsWorked: value }); notify(); }}
            className="space-y-2 md:space-y-3"
          >
            {yearsOptions.map((option) => (
              <label
                key={option.value}
                htmlFor={`years-${option.value}`}
                className={cn(
                  "flex items-center space-x-3 p-2.5 border-2 rounded-xl cursor-pointer transition-all",
                  formData.yearsWorked === option.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                <RadioGroupItem value={option.value} id={`years-${option.value}`} />
                <Label htmlFor={`years-${option.value}`} className="text-sm md:text-base cursor-pointer flex-1">{option.label}</Label>
              </label>
            ))}
          </RadioGroup>
        </div>
      </FormStep>

      {/* Step 5: Résultat instantané (récompense avant les coordonnées) */}
      <FormStep isActive={currentStep === 5}>
        {(() => {
          const level = computePotential();
          const badge = level === "high"
            ? t("forms.lpp.result.badgeHigh", "Potentiel élevé")
            : level === "medium"
              ? t("forms.lpp.result.badgeMedium", "Potentiel modéré")
              : t("forms.lpp.result.badgeLow", "À vérifier");
          const msg = level === "high"
            ? t("forms.lpp.result.messageHigh", "Les personnes dans ta situation ont souvent plusieurs comptes de libre passage oubliés en Suisse.")
            : level === "medium"
              ? t("forms.lpp.result.messageMedium", "Ta situation a pu laisser un ou plusieurs avoirs de 2e pilier en attente.")
              : t("forms.lpp.result.messageLow", "Même une courte carrière en Suisse peut avoir laissé un avoir oublié.");
          return (
            <div className="animate-fade-in flex flex-col items-center gap-1.5 py-1 text-center md:gap-3 md:py-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 md:h-16 md:w-16">
                <Sparkles className="h-6 w-6 text-emerald-600 md:h-8 md:w-8" />
              </div>
              <span className="rounded-full bg-primary px-3 py-1 text-xs font-black uppercase tracking-wide text-white md:text-sm">
                {badge}
              </span>
              <h3 className="max-w-md text-sm font-black leading-tight text-emerald-950 md:text-2xl">
                {t("forms.lpp.result.heading", "Ton profil indique un potentiel d'avoirs dispersés")}
              </h3>
              <p className="max-w-md text-xs leading-snug text-emerald-800/80 md:text-base">{msg}</p>
              <p className="text-xs font-bold text-primary md:text-lg">
                {t("forms.lpp.result.cta", "Lance ta recherche gratuite 👇")}
              </p>
              <p className="max-w-md text-[10px] leading-tight text-emerald-700/60 md:text-xs">
                {t("forms.lpp.result.disclaimer", "Résultat indicatif selon tes réponses. Ne constitue pas un conseil financier. Aucun montant n'est garanti.")}
              </p>
            </div>
          );
        })()}
      </FormStep>

      {/* Step 6: Birth date */}
      <FormStep isActive={currentStep === 6}>
        <div className="space-y-2.5 md:space-y-5">
          <p className="text-xs md:text-base font-medium text-foreground mb-1.5 md:mb-3">{t("forms.lpp.birthDateQuestion")}</p>
          <FormFieldWrapper label={t("forms.lpp.birthDate")} htmlFor="birthDate" required>
            <Input
              id="birthDate"
              value={formData.birthDate}
              onChange={(e) => {
                const val = e.target.value;
                let formatted = val.replace(/[^\d/]/g, '');
                if (formatted.length === 2 && !formatted.includes('/')) formatted += '/';
                if (formatted.length === 5 && formatted.split('/').length === 2) formatted += '/';
                if (formatted.length <= 10) {
                  updateFormData({ birthDate: formatted });
                  notifyDelayed();
                }
              }}
              placeholder="JJ/MM/AAAA"
              inputMode="numeric"
              maxLength={10}
              className="h-11 md:h-14 text-sm md:text-lg"
            />
          </FormFieldWrapper>
        </div>
      </FormStep>

      {/* Step 7: Identity */}
      <FormStep isActive={currentStep === 7}>
        <div className="space-y-2.5 md:space-y-5">
          <div className="text-center mb-2 md:mb-4">
            <div className="hidden md:inline-flex items-center justify-center w-9 h-9 md:w-14 md:h-14 rounded-full bg-primary/10 mb-1.5 md:mb-3">
              <User className="h-5 w-5 md:h-8 md:w-8 text-primary" />
            </div>
            <h3 className="text-sm md:text-xl font-semibold">{t("forms.contact.almostDone")}</h3>
            <p className="text-xs md:text-base text-muted-foreground">{t("forms.contact.nameStepDescription")}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 md:gap-4">
            <FormFieldWrapper label={t("forms.contact.firstName")} htmlFor="firstName" required>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => { updateFormData({ firstName: e.target.value }); notifyDelayedLong(); }}
                className="h-11 md:h-14 text-sm md:text-lg"
              />
            </FormFieldWrapper>
            <FormFieldWrapper label={t("forms.contact.lastName")} htmlFor="lastName" required>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => { updateFormData({ lastName: e.target.value }); notifyDelayedLong(); }}
                className="h-11 md:h-14 text-sm md:text-lg"
              />
            </FormFieldWrapper>
          </div>
        </div>
      </FormStep>

      {/* Step 8: Contact */}
      <FormStep isActive={currentStep === 8}>
        <div className="space-y-2 md:space-y-5">
          <div className="text-center mb-2 md:mb-4">
            <div className="hidden md:inline-flex items-center justify-center w-9 h-9 md:w-14 md:h-14 rounded-full bg-primary/10 mb-1.5 md:mb-3">
              <Phone className="h-5 w-5 md:h-8 md:w-8 text-primary" />
            </div>
            <h3 className="text-sm md:text-xl font-semibold">{t("forms.lpp.ctaFinal")}</h3>
            <p className="hidden md:block text-xs md:text-base text-muted-foreground">{t("forms.contact.contactStepDescription")}</p>
          </div>

          <FormFieldWrapper label={t("forms.contact.email")} htmlFor="email" required error={stepErrors.email}>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={formData.email}
              onChange={(e) => { updateFormData({ email: e.target.value }); notifyDelayed(); }}
              className={cn("h-11 md:h-14 text-sm md:text-lg", stepErrors.email && "border-destructive")}
            />
          </FormFieldWrapper>

          <FormFieldWrapper label={t("forms.contact.phone")} htmlFor="phone" required error={stepErrors.phone}>
            <PhoneInputCH
              id="phone"
              value={formData.phone}
              onChange={(e) => { updateFormData({ phone: formatSwissPhone(e.target.value) }); notifyDelayed(); }}
              placeholder="79 123 45 67" hasError={!!stepErrors.phone}
            />
          </FormFieldWrapper>

          <div className="flex items-center gap-2 p-1 md:p-4 bg-muted/50 rounded-lg">
            <Lock className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground flex-shrink-0" />
            <p className="text-[10px] md:text-sm text-muted-foreground">{t("forms.contact.privacyNote")}</p>
          </div>
        </div>
      </FormStep>

    </FormContainer>
    <SmsVerificationModal {...otpModalProps} />
    </>
  );
};

export default LppForm;
