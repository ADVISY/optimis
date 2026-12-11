import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocalizedPath } from "@/hooks/useLocalizedPath";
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
import { PhoneInputCH } from "@/components/forms/PhoneInputCH";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Lock, User, Phone, PiggyBank } from "lucide-react";
import { cn } from "@/lib/utils";
import { daysUntilYearEnd, estimateTaxSaving } from "@/utils/pillar3aTaxSaving";

// ----------------------------------------------------------------------------
// Tunnel 3e pilier « économie d'impôt » (landing des campagnes Meta / Google).
// Même recette que le tunnel LPP : questions en 1 clic → résultat instantané
// (fourchette d'économie d'impôt) → coordonnées → OTP SMS → /merci-3a.
// formType "pillar-3a" conservé : même webhook Zapier / même routage courtier.
// ----------------------------------------------------------------------------

interface Pillar3TaxFormData {
  professionalStatus: string;
  incomeRange: string;
  canton: string;
  contributionLevel: string;
  ageRange: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

const TOTAL_STEPS = 8;
const RESULT_STEP = 6;

const formatCHF = (n: number) => new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(n);

/** Âge représentatif envoyé au CRM (colonne numérique `age`). */
const AGE_VALUE: Record<string, number> = { "18-25": 22, "26-35": 30, "36-45": 40, "46-55": 50, "56-64": 60 };

interface Choice { value: string; label: string }

const ChoiceList = ({ name, value, options, onChange, columns = 1 }: {
  name: string;
  value: string;
  options: Choice[];
  onChange: (v: string) => void;
  columns?: 1 | 2;
}) => (
  <RadioGroup
    value={value}
    onValueChange={onChange}
    className={cn("gap-2 md:gap-3", columns === 2 ? "grid grid-cols-2" : "grid")}
  >
    {options.map((o) => (
      <label
        key={o.value}
        htmlFor={`${name}-${o.value}`}
        className={cn(
          "flex items-center space-x-3 p-2.5 border-2 rounded-xl cursor-pointer transition-all",
          value === o.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
        )}
      >
        <RadioGroupItem value={o.value} id={`${name}-${o.value}`} />
        <Label htmlFor={`${name}-${o.value}`} className="text-sm md:text-base cursor-pointer flex-1">{o.label}</Label>
      </label>
    ))}
  </RadioGroup>
);

const Pillar3TaxForm = () => {
  const { t } = useTranslation();
  const { localizedPath } = useLocalizedPath();
  const { attemptedNext, markAttempted, resetAttempted, formatSwissPhone, isValidEmail, isValidPhone, getContactErrors, getIdentityErrors, showValidationToast } = useFormValidation();

  const initialData: Pillar3TaxFormData = {
    professionalStatus: "",
    incomeRange: "",
    canton: "",
    contributionLevel: "",
    ageRange: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  };

  const { submitLead, isSubmitting } = useLeadSubmission({ formType: "pillar-3a" });

  const { currentStep, formData, isLastStep, updateFormData, nextStep, previousStep } = useMultiStepForm({
    initialData,
    totalSteps: TOTAL_STEPS,
    onSubmit: async () => {},
  });

  const statusOptions: Choice[] = [
    { value: "employee", label: t("forms.pillar3Tax.status.employee", "Salarié(e)") },
    { value: "self-employed", label: t("forms.pillar3Tax.status.selfEmployed", "Indépendant(e)") },
    { value: "executive", label: t("forms.pillar3Tax.status.executive", "Cadre / dirigeant(e)") },
    { value: "other", label: t("forms.pillar3Tax.status.other", "Autre situation") },
  ];
  const incomeOptions: Choice[] = [
    { value: "0-50000", label: "< CHF 50'000" },
    { value: "50000-80000", label: "CHF 50'000 – 80'000" },
    { value: "80000-120000", label: "CHF 80'000 – 120'000" },
    { value: "120000-200000", label: "CHF 120'000 – 200'000" },
    { value: "200000+", label: "> CHF 200'000" },
  ];
  const cantonOptions: Choice[] = [
    { value: "GE", label: "Genève" },
    { value: "VD", label: "Vaud" },
    { value: "VS", label: "Valais" },
    { value: "FR", label: "Fribourg" },
    { value: "NE", label: "Neuchâtel" },
    { value: "JU", label: "Jura" },
    { value: "BE", label: "Berne" },
    { value: "other", label: t("forms.pillar3Tax.otherCanton", "Autre canton") },
  ];
  const contributionOptions: Choice[] = [
    { value: "none", label: t("forms.pillar3Tax.contribution.none", "Non, pas encore") },
    { value: "partial", label: t("forms.pillar3Tax.contribution.partial", "Oui, mais je ne verse pas le maximum") },
    { value: "max", label: t("forms.pillar3Tax.contribution.max", "Oui, je verse le maximum") },
  ];
  const ageOptions: Choice[] = [
    { value: "18-25", label: "18 – 25 ans" },
    { value: "26-35", label: "26 – 35 ans" },
    { value: "36-45", label: "36 – 45 ans" },
    { value: "46-55", label: "46 – 55 ans" },
    { value: "56-64", label: "56 – 64 ans" },
  ];

  const labelOf = (opts: Choice[], v: string) => opts.find((o) => o.value === v)?.label ?? v;

  const estimate = useMemo(
    () => estimateTaxSaving(formData.professionalStatus, formData.incomeRange, formData.canton),
    [formData.professionalStatus, formData.incomeRange, formData.canton],
  );
  const daysLeft = daysUntilYearEnd();

  const performSubmit = useCallback(async () => {
    const estimateLabel = estimate ? `CHF ${formatCHF(estimate.low)} – ${formatCHF(estimate.high)} / an` : "-";
    await submitLead({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      canton: formData.canton === "other" ? labelOf(cantonOptions, "other") : formData.canton,
      age: AGE_VALUE[formData.ageRange],
      ageRange: labelOf(ageOptions, formData.ageRange),
      professionalStatus: labelOf(statusOptions, formData.professionalStatus),
      incomeRange: labelOf(incomeOptions, formData.incomeRange),
      hasExistingPillar3: formData.contributionLevel === "none" ? t("common.no") : t("common.yes"),
      contributionLevel: labelOf(contributionOptions, formData.contributionLevel),
      objective: t("forms.pillar3Tax.objectiveTax", "Économies d'impôts"),
      estimatedTaxSaving: estimateLabel,
      funnel: "tunnel-3a-impots",
    });
    try {
      sessionStorage.setItem("pillar3_tax_estimate", JSON.stringify({
        low: estimate?.low, high: estimate?.high, contributionLevel: formData.contributionLevel,
      }));
    } catch { /* sessionStorage indisponible (navigation privée) */ }
    window.location.assign(localizedPath("/merci-3a"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, estimate, submitLead, localizedPath]);

  const { startOtpFlow, otpModalProps } = useOtpFormFlow({
    onOtpVerified: performSubmit,
    getPhone: () => formData.phone,
  });

  const handleSubmit = async () => { await startOtpFlow(); };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1: return formData.professionalStatus !== "";
      case 2: return formData.incomeRange !== "";
      case 3: return formData.canton !== "";
      case 4: return formData.contributionLevel !== "";
      case 5: return formData.ageRange !== "";
      case RESULT_STEP: return true;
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
    if (!canProceed) { showValidationToast(); return; }
    resetAttempted();
    if (isLastStep) handleSubmit(); else nextStep();
  };

  const question = (text: string) => (
    <p className="text-xs md:text-base font-medium text-foreground mb-1.5 md:mb-3">{text}</p>
  );

  const alreadyMax = formData.contributionLevel === "max";

  return (
    <>
      <FormContainer
        title={t("forms.pillar3Tax.title", "Votre économie d'impôt 3e pilier")}
        description={t("forms.pillar3Tax.description", "5 questions, résultat immédiat")}
        currentStep={currentStep}
        totalSteps={TOTAL_STEPS}
        clientName={formData.firstName}
        product="pilier3"
        guideMessages={["30 secondes, et vous savez combien d'impôts vous pouvez économiser."]}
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
        <FormStep isActive={currentStep === 1}>
          {question(t("forms.pillar3Tax.statusQuestion", "Quelle est votre situation professionnelle ?"))}
          <ChoiceList name="status" value={formData.professionalStatus} options={statusOptions}
            onChange={(v) => { updateFormData({ professionalStatus: v }); notify(); }} />
        </FormStep>

        <FormStep isActive={currentStep === 2}>
          {question(t("forms.pillar3Tax.incomeQuestion", "Quel est votre revenu brut annuel ?"))}
          <ChoiceList name="income" value={formData.incomeRange} options={incomeOptions}
            onChange={(v) => { updateFormData({ incomeRange: v }); notify(); }} />
        </FormStep>

        <FormStep isActive={currentStep === 3}>
          {question(t("forms.pillar3Tax.cantonQuestion", "Dans quel canton payez-vous vos impôts ?"))}
          <ChoiceList name="canton" value={formData.canton} options={cantonOptions} columns={2}
            onChange={(v) => { updateFormData({ canton: v }); notify(); }} />
        </FormStep>

        <FormStep isActive={currentStep === 4}>
          {question(t("forms.pillar3Tax.contributionQuestion", "Avez-vous déjà un 3e pilier ?"))}
          <ChoiceList name="contribution" value={formData.contributionLevel} options={contributionOptions}
            onChange={(v) => { updateFormData({ contributionLevel: v }); notify(); }} />
        </FormStep>

        <FormStep isActive={currentStep === 5}>
          {question(t("forms.pillar3Tax.ageQuestion", "Quel âge avez-vous ?"))}
          <ChoiceList name="age" value={formData.ageRange} options={ageOptions}
            onChange={(v) => { updateFormData({ ageRange: v }); notify(); }} />
        </FormStep>

        {/* Résultat instantané : la récompense AVANT les coordonnées */}
        <FormStep isActive={currentStep === RESULT_STEP}>
          <div className="animate-fade-in flex flex-col items-center gap-1.5 py-1 text-center md:gap-3 md:py-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 md:h-16 md:w-16">
              <PiggyBank className="h-6 w-6 text-emerald-600 md:h-8 md:w-8" />
            </div>
            {estimate && (
              <>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800/80 md:text-sm">
                  {alreadyMax
                    ? t("forms.pillar3Tax.result.labelMax", "Votre 3e pilier vous fait économiser environ")
                    : t("forms.pillar3Tax.result.label", "Vous pourriez économiser chaque année environ")}
                </p>
                <p className="font-heading text-3xl font-black leading-none text-primary md:text-5xl">
                  CHF {formatCHF(estimate.low)} – {formatCHF(estimate.high)}
                </p>
                <p className="text-xs text-emerald-800/80 md:text-base">
                  {t("forms.pillar3Tax.result.basis", "d'impôts, en versant jusqu'à CHF {{max}} par an", { max: formatCHF(estimate.maxContribution) })}
                </p>
              </>
            )}
            <p className="max-w-md text-xs leading-snug text-emerald-950 md:text-base">
              {alreadyMax
                ? t("forms.pillar3Tax.result.messageMax", "Bien joué. Mais selon où il est placé, votre 3a peut rapporter beaucoup plus : un conseiller compare gratuitement les frais et le rendement.")
                : t("forms.pillar3Tax.result.message", "Un conseiller vous présente gratuitement les solutions adaptées (banque ou assurance) pour en profiter.")}
            </p>
            {daysLeft > 0 && daysLeft <= 45 && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 md:text-sm">
                ⏰ {t("forms.pillar3Tax.result.deadline", "Plus que {{days}} jours pour verser avant le 31 décembre", { days: daysLeft })}
              </span>
            )}
            <p className="text-xs font-bold text-primary md:text-lg">
              {t("forms.pillar3Tax.result.cta", "Recevez votre analyse gratuite 👇")}
            </p>
            <p className="max-w-md text-[10px] leading-tight text-emerald-700/60 md:text-xs">
              {t("forms.pillar3Tax.result.disclaimer", "Estimation indicative selon un taux d'imposition moyen de votre canton et de votre tranche de revenu. Ne constitue pas un conseil fiscal ou financier. Le montant réel dépend de votre situation.")}
            </p>
          </div>
        </FormStep>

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
                <Input id="firstName" value={formData.firstName} autoComplete="given-name"
                  onChange={(e) => { updateFormData({ firstName: e.target.value }); notifyDelayedLong(); }}
                  className="h-11 md:h-14 text-sm md:text-lg" />
              </FormFieldWrapper>
              <FormFieldWrapper label={t("forms.contact.lastName")} htmlFor="lastName" required>
                <Input id="lastName" value={formData.lastName} autoComplete="family-name"
                  onChange={(e) => { updateFormData({ lastName: e.target.value }); notifyDelayedLong(); }}
                  className="h-11 md:h-14 text-sm md:text-lg" />
              </FormFieldWrapper>
            </div>
          </div>
        </FormStep>

        <FormStep isActive={currentStep === 8}>
          <div className="space-y-2 md:space-y-5">
            <div className="text-center mb-2 md:mb-4">
              <div className="hidden md:inline-flex items-center justify-center w-9 h-9 md:w-14 md:h-14 rounded-full bg-primary/10 mb-1.5 md:mb-3">
                <Phone className="h-5 w-5 md:h-8 md:w-8 text-primary" />
              </div>
              <h3 className="text-sm md:text-xl font-semibold">
                {t("forms.pillar3Tax.ctaFinal", "Où vous envoyer votre analyse gratuite ?")}
              </h3>
              <p className="hidden md:block text-xs md:text-base text-muted-foreground">{t("forms.contact.contactStepDescription")}</p>
            </div>
            <FormFieldWrapper label={t("forms.contact.email")} htmlFor="email" required error={stepErrors.email}>
              <Input id="email" type="email" inputMode="email" autoComplete="email" value={formData.email}
                onChange={(e) => { updateFormData({ email: e.target.value }); notifyDelayed(); }}
                className={cn("h-11 md:h-14 text-sm md:text-lg", stepErrors.email && "border-destructive")} />
            </FormFieldWrapper>
            <FormFieldWrapper label={t("forms.contact.phone")} htmlFor="phone" required error={stepErrors.phone}>
              <PhoneInputCH id="phone" value={formData.phone}
                onChange={(e) => { updateFormData({ phone: formatSwissPhone(e.target.value) }); notifyDelayed(); }}
                placeholder="79 123 45 67" hasError={!!stepErrors.phone} />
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

export default Pillar3TaxForm;
