import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import FormContainer from "@/components/forms/FormContainer";
import FormStep from "@/components/forms/FormStep";
import FormNavigation from "@/components/forms/FormNavigation";
import FormFieldWrapper from "@/components/forms/FormField";
import { OptionButtons } from "@/components/forms/OptionButtons";
import { useMultiStepForm } from "@/hooks/useMultiStepForm";
import { useLeadSubmission } from "@/hooks/useLeadSubmission";
import { fireLeadConversion, getLastLeadId } from "@/lib/leadTracking";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { PhoneInputCH } from "@/components/forms/PhoneInputCH";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, User, Phone, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFormValidation } from "@/hooks/useFormValidation";
import { useAutoAdvance } from "@/hooks/useAutoAdvance";
import { useOtpFormFlow } from "@/hooks/useOtpFormFlow";
import SmsVerificationModal from "@/components/forms/SmsVerificationModal";
import { cn } from "@/lib/utils";

// Éléments fiscaux (étape "cochez ce qui vous concerne") — regroupe 7 des
// questions oui/non en une seule étape pour garder un tunnel court.
const FISCAL_KEYS = [
  "isOwner",
  "hasRenovation",
  "hasLppBuyback",
  "hasThirdPillar",
  "incomeOver120k",
] as const;
type FiscalKey = (typeof FISCAL_KEYS)[number];

interface DeclarationImpotFormData {
  postalCode: string;
  maritalStatus: string;
  birthYear: string;
  hasChildren: string;
  childrenCount: string;
  professionalSituation: string;
  isOwner: boolean;
  hasRenovation: boolean;
  hasLppBuyback: boolean;
  hasThirdPillar: boolean;
  incomeOver120k: boolean;
  firstName: string;
  lastName: string;
  phone: string;
}

const TOTAL_STEPS = 8;
const CURRENT_YEAR = new Date().getFullYear();

const DeclarationImpotForm = () => {
  const { t } = useTranslation();
  const [showResults, setShowResults] = useState(false);
  const {
    attemptedNext,
    markAttempted,
    resetAttempted,
    formatSwissPhone,
    isValidPhone,
    getIdentityErrors,
    showValidationToast,
  } = useFormValidation();

  const initialData: DeclarationImpotFormData = {
    postalCode: "",
    maritalStatus: "",
    birthYear: "",
    hasChildren: "",
    childrenCount: "",
    professionalSituation: "",
    isOwner: false,
    hasRenovation: false,
    hasLppBuyback: false,
    hasThirdPillar: false,
    incomeOver120k: false,
    firstName: "",
    lastName: "",
    phone: "",
  };

  const { submitLead, isSubmitting } = useLeadSubmission({
    formType: "declaration-impot",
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
    const maritalMap: Record<string, string> = {
      celibataire: t("forms.declarationImpot.marital.single", "Célibataire"),
      marie: t("forms.declarationImpot.marital.married", "Marié(e)"),
      partenariat: t("forms.declarationImpot.marital.partnership", "Partenariat enregistré"),
      divorce: t("forms.declarationImpot.marital.divorced", "Divorcé(e) / séparé(e)"),
      veuf: t("forms.declarationImpot.marital.widowed", "Veuf(ve)"),
    };
    const proMap: Record<string, string> = {
      salarie: t("forms.declarationImpot.pro.employee", "Salarié(e)"),
      independant: t("forms.declarationImpot.pro.selfEmployed", "Indépendant(e)"),
      dirigeant: t("forms.declarationImpot.pro.executive", "Dirigeant(e) / cadre"),
      retraite: t("forms.declarationImpot.pro.retired", "Retraité(e)"),
      "sans-activite": t("forms.declarationImpot.pro.inactive", "Sans activité lucrative"),
      etudiant: t("forms.declarationImpot.pro.student", "Étudiant(e)"),
    };
    const yes = t("common.yes", "Oui");
    const no = t("common.no", "Non");

    const translatedData = {
      ...formData,
      maritalStatus: maritalMap[formData.maritalStatus] ?? formData.maritalStatus,
      professionalSituation: proMap[formData.professionalSituation] ?? formData.professionalSituation,
      hasChildren: formData.hasChildren === "yes" ? yes : no,
      childrenCount: formData.hasChildren === "yes" ? formData.childrenCount || "-" : "0",
      isOwner: formData.isOwner ? yes : no,
      hasRenovation: formData.hasRenovation ? yes : no,
      hasLppBuyback: formData.hasLppBuyback ? yes : no,
      hasThirdPillar: formData.hasThirdPillar ? yes : no,
      incomeOver120k: formData.incomeOver120k ? yes : no,
    };

    const sent = await submitLead(translatedData as unknown as Record<string, unknown>);
    if (!sent) return;
    setShowResults(true);
    fireLeadConversion({
      pageKey: "merci-declaration-impot",
      leadId: getLastLeadId(),
      googleAdsSendTo: "AW-16586911321/1MwiCK30gpAcENncoOU9",
    });
  }, [formData, submitLead, t]);

  const { startOtpFlow, otpModalProps } = useOtpFormFlow({
    onOtpVerified: performSubmit,
    getPhone: () => formData.phone,
  });

  const handleSubmit = async () => {
    await startOtpFlow();
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return formData.postalCode.replace(/\D/g, "").length >= 4;
      case 2:
        return formData.maritalStatus !== "";
      case 3: {
        const year = parseInt(formData.birthYear, 10);
        return /^\d{4}$/.test(formData.birthYear) && year >= 1920 && year <= CURRENT_YEAR;
      }
      case 4:
        return (
          formData.hasChildren === "no" ||
          (formData.hasChildren === "yes" && formData.childrenCount !== "")
        );
      case 5:
        return formData.professionalSituation !== "";
      case 6:
        return true; // éléments fiscaux : optionnel
      case 7:
        return formData.firstName.trim() !== "" && formData.lastName.trim() !== "";
      case 8:
        return isValidPhone(formData.phone);
      default:
        return true;
    }
  };

  const getStepErrors = (step: number): Record<string, string> => {
    if (step === 7) return getIdentityErrors(formData.firstName, formData.lastName);
    if (step === 8) {
      const errs: Record<string, string> = {};
      if (!formData.phone.trim() || !isValidPhone(formData.phone)) {
        errs.phone = t("forms.validation.mobileOnly", "Seuls les numéros mobiles sont acceptés (06, 07, +41 7X, +33 6/7)");
      }
      return errs;
    }
    return {};
  };

  const canProceed = validateStep(currentStep);
  const { notify, notifyDelayed, notifyDelayedLong } = useAutoAdvance(
    currentStep,
    nextStep,
    canProceed,
    isLastStep,
    handleSubmit,
  );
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

  if (showResults) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="border-2 border-primary/20">
          <CardContent className="p-8 text-center space-y-6">
            <div className="inline-flex p-4 rounded-full bg-green-100">
              <CheckCircle className="h-12 w-12 text-green-600" />
            </div>

            <h2 className="text-2xl font-bold">
              {t("forms.declarationImpot.successTitle", "Merci, votre demande est bien enregistrée !")}
            </h2>

            <p className="text-muted-foreground">
              {t(
                "forms.declarationImpot.successDescription",
                "Un conseiller fiscal partenaire vous contactera rapidement pour préparer votre déclaration d'impôt et optimiser vos déductions.",
              )}
            </p>

            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">
                {t(
                  "forms.declarationImpot.successNote",
                  "Service sans engagement. Nous ne transmettons vos données qu'à un conseiller agréé.",
                )}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <FormContainer
        title={t("forms.declarationImpot.title", "Déclaration d'impôt")}
        description={t(
          "forms.declarationImpot.description",
          "Quelques questions pour qu'un conseiller prépare et optimise votre déclaration.",
        )}
        currentStep={currentStep}
        totalSteps={TOTAL_STEPS}
        clientName={formData.firstName}
        guideMessages={[
          t("forms.declarationImpot.guide.postal", "Commençons simplement : votre code postal pour situer votre canton."),
          t("forms.declarationImpot.guide.marital", "Votre situation maritale détermine le type de déclaration."),
          t("forms.declarationImpot.guide.birth", "Votre année de naissance, pour adapter nos conseils."),
          t("forms.declarationImpot.guide.children", "Les enfants à charge ouvrent droit à des déductions."),
          t("forms.declarationImpot.guide.pro", "Votre situation professionnelle influence votre imposition."),
          t("forms.declarationImpot.guide.fiscal", "Cochez ce qui vous concerne : ce sont autant de déductions possibles."),
          undefined,
          undefined,
        ]}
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
        {/* Step 1: Code postal */}
        <FormStep isActive={currentStep === 1}>
          <FormFieldWrapper label={t("forms.declarationImpot.postalCode", "Code postal")} htmlFor="postalCode" required>
            <Input
              id="postalCode"
              type="text"
              inputMode="numeric"
              value={formData.postalCode}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 4);
                updateFormData({ postalCode: val });
                if (val.length === 4) notifyDelayed();
              }}
              placeholder="1000"
              className="h-11 md:h-14 text-sm md:text-lg"
              maxLength={4}
            />
          </FormFieldWrapper>
        </FormStep>

        {/* Step 2: Situation maritale */}
        <FormStep isActive={currentStep === 2}>
          <FormFieldWrapper label={t("forms.declarationImpot.maritalStatus", "Votre situation maritale")} required>
            <OptionButtons
              ariaLabel={t("forms.declarationImpot.maritalStatus", "Votre situation maritale")}
              value={formData.maritalStatus}
              onValueChange={(value) => {
                updateFormData({ maritalStatus: value });
                notify();
              }}
              columns={2}
              options={[
                { value: "celibataire", label: t("forms.declarationImpot.marital.single", "Célibataire") },
                { value: "marie", label: t("forms.declarationImpot.marital.married", "Marié(e)") },
                { value: "partenariat", label: t("forms.declarationImpot.marital.partnership", "Partenariat enregistré") },
                { value: "divorce", label: t("forms.declarationImpot.marital.divorced", "Divorcé(e) / séparé(e)") },
                { value: "veuf", label: t("forms.declarationImpot.marital.widowed", "Veuf(ve)") },
              ]}
            />
          </FormFieldWrapper>
        </FormStep>

        {/* Step 3: Année de naissance */}
        <FormStep isActive={currentStep === 3}>
          <FormFieldWrapper label={t("forms.declarationImpot.birthYear", "Votre année de naissance")} htmlFor="birthYear" required>
            <Input
              id="birthYear"
              type="text"
              inputMode="numeric"
              value={formData.birthYear}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 4);
                updateFormData({ birthYear: val });
                if (val.length === 4) notifyDelayed();
              }}
              placeholder="1985"
              className="h-11 md:h-14 text-sm md:text-lg"
              maxLength={4}
            />
          </FormFieldWrapper>
        </FormStep>

        {/* Step 4: Enfants à charge */}
        <FormStep isActive={currentStep === 4}>
          <div className="space-y-4">
            <FormFieldWrapper label={t("forms.declarationImpot.hasChildren", "Avez-vous des enfants à charge ?")} required>
              <RadioGroup
                value={formData.hasChildren}
                onValueChange={(value) => {
                  updateFormData({
                    hasChildren: value,
                    childrenCount: value === "no" ? "0" : formData.childrenCount,
                  });
                  notify();
                }}
                className="grid grid-cols-2 gap-3"
              >
                {[
                  { value: "yes", label: t("common.yes", "Oui") },
                  { value: "no", label: t("common.no", "Non") },
                ].map((option) => (
                  <label
                    key={option.value}
                    htmlFor={`children-${option.value}`}
                    className={cn(
                      "flex items-center space-x-2 p-3 md:p-4 border-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-all",
                      formData.hasChildren === option.value && "border-primary bg-primary/5",
                    )}
                  >
                    <RadioGroupItem value={option.value} id={`children-${option.value}`} />
                    <span className="flex-1 text-sm md:text-lg">{option.label}</span>
                  </label>
                ))}
              </RadioGroup>
            </FormFieldWrapper>

            {formData.hasChildren === "yes" && (
              <FormFieldWrapper label={t("forms.declarationImpot.childrenCount", "Nombre d'enfants à charge")} required>
                <OptionButtons
                  ariaLabel={t("forms.declarationImpot.childrenCount", "Nombre d'enfants à charge")}
                  value={formData.childrenCount}
                  onValueChange={(value) => {
                    updateFormData({ childrenCount: value });
                    notify();
                  }}
                  columns={4}
                  options={[
                    { value: "1", label: "1" },
                    { value: "2", label: "2" },
                    { value: "3", label: "3" },
                    { value: "4", label: "4" },
                    { value: "5+", label: "5+" },
                  ]}
                />
              </FormFieldWrapper>
            )}
          </div>
        </FormStep>

        {/* Step 5: Situation professionnelle */}
        <FormStep isActive={currentStep === 5}>
          <FormFieldWrapper label={t("forms.declarationImpot.professionalSituation", "Votre situation professionnelle")} required>
            <RadioGroup
              value={formData.professionalSituation}
              onValueChange={(value) => {
                updateFormData({ professionalSituation: value });
                notify();
              }}
              className="grid gap-3"
            >
              {[
                { value: "salarie", label: t("forms.declarationImpot.pro.employee", "Salarié(e)") },
                { value: "independant", label: t("forms.declarationImpot.pro.selfEmployed", "Indépendant(e)") },
                { value: "dirigeant", label: t("forms.declarationImpot.pro.executive", "Dirigeant(e) / cadre") },
                { value: "retraite", label: t("forms.declarationImpot.pro.retired", "Retraité(e)") },
                { value: "sans-activite", label: t("forms.declarationImpot.pro.inactive", "Sans activité lucrative") },
                { value: "etudiant", label: t("forms.declarationImpot.pro.student", "Étudiant(e)") },
              ].map((option) => (
                <label
                  key={option.value}
                  htmlFor={`pro-${option.value}`}
                  className={cn(
                    "flex items-center space-x-2 p-3 md:p-4 border rounded-lg hover:bg-muted/50 cursor-pointer",
                    formData.professionalSituation === option.value && "border-primary bg-primary/5",
                  )}
                >
                  <RadioGroupItem value={option.value} id={`pro-${option.value}`} />
                  <span className="flex-1 text-sm md:text-lg">{option.label}</span>
                </label>
              ))}
            </RadioGroup>
          </FormFieldWrapper>
        </FormStep>

        {/* Step 6: Éléments fiscaux (déductions possibles) */}
        <FormStep isActive={currentStep === 6}>
          <FormFieldWrapper
            label={t("forms.declarationImpot.fiscalTitle", "Cochez ce qui vous concerne")}
            helpText={t(
              "forms.declarationImpot.fiscalSubtitle",
              "Ces éléments ouvrent souvent droit à des déductions. Tout est facultatif.",
            )}
          >
            <div className="grid gap-3">
              {([
                { key: "isOwner", label: t("forms.declarationImpot.fiscal.owner", "Propriétaire de mon logement") },
                { key: "hasRenovation", label: t("forms.declarationImpot.fiscal.renovation", "Travaux / rénovation") },
                { key: "hasLppBuyback", label: t("forms.declarationImpot.fiscal.lpp", "Rachat LPP (2e pilier)") },
                { key: "hasThirdPillar", label: t("forms.declarationImpot.fiscal.thirdPillar", "3e pilier (3a / 3b)") },
                { key: "incomeOver120k", label: t("forms.declarationImpot.fiscal.income120k", "Revenu annuel > 120'000 CHF") },
              ] as { key: FiscalKey; label: string }[]).map((item) => {
                const checked = formData[item.key];
                return (
                  <label
                    key={item.key}
                    htmlFor={`fiscal-${item.key}`}
                    className={cn(
                      "flex items-center gap-3 p-3 md:p-4 border-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-all",
                      checked && "border-primary bg-primary/5",
                    )}
                  >
                    <Checkbox
                      id={`fiscal-${item.key}`}
                      checked={checked}
                      onCheckedChange={(value) =>
                        updateFormData({ [item.key]: value === true } as Partial<DeclarationImpotFormData>)
                      }
                    />
                    <span className="flex-1 text-sm md:text-lg">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </FormFieldWrapper>
        </FormStep>

        {/* Step 7: Identité */}
        <FormStep isActive={currentStep === 7}>
          <div className="space-y-4 md:space-y-6">
            <div className="hidden text-center mb-3 md:mb-6">
              <div className="inline-flex items-center justify-center w-12 h-12 md:w-16 md:h-16 rounded-full bg-primary/10 mb-2 md:mb-4">
                <User className="h-6 w-6 md:h-8 md:w-8 text-primary" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:gap-4">
              <FormFieldWrapper label={t("forms.contact.firstName", "Prénom")} htmlFor="firstName" required error={stepErrors.firstName}>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => {
                    updateFormData({ firstName: e.target.value });
                    notifyDelayedLong();
                  }}
                  className={cn("h-11 md:h-14 text-sm md:text-lg", stepErrors.firstName && "border-red-400")}
                />
              </FormFieldWrapper>
              <FormFieldWrapper label={t("forms.contact.lastName", "Nom")} htmlFor="lastName" required error={stepErrors.lastName}>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => {
                    updateFormData({ lastName: e.target.value });
                    notifyDelayedLong();
                  }}
                  className={cn("h-11 md:h-14 text-sm md:text-lg", stepErrors.lastName && "border-red-400")}
                />
              </FormFieldWrapper>
            </div>
          </div>
        </FormStep>

        {/* Step 8: Contact (téléphone) */}
        <FormStep isActive={currentStep === 8}>
          <div className="space-y-4 md:space-y-6">
            <div className="hidden text-center mb-3 md:mb-6">
              <div className="inline-flex items-center justify-center w-12 h-12 md:w-16 md:h-16 rounded-full bg-primary/10 mb-2 md:mb-4">
                <Phone className="h-6 w-6 md:h-8 md:w-8 text-primary" />
              </div>
            </div>

            <FormFieldWrapper label={t("forms.contact.phone", "Téléphone")} htmlFor="phone" required error={stepErrors.phone}>
              <PhoneInputCH
                id="phone"
                value={formData.phone}
                onChange={(e) => {
                  updateFormData({ phone: formatSwissPhone(e.target.value) });
                  notifyDelayed();
                }}
                placeholder="79 123 45 67"
                hasError={!!stepErrors.phone}
              />
            </FormFieldWrapper>

            <div className="flex items-center gap-2 p-3 md:p-4 bg-muted/50 rounded-lg">
              <Lock className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground flex-shrink-0" />
              <p className="text-xs md:text-sm text-muted-foreground">{t("forms.contact.privacyNote")}</p>
            </div>
          </div>
        </FormStep>
      </FormContainer>
      <SmsVerificationModal {...otpModalProps} />
    </>
  );
};

export default DeclarationImpotForm;
