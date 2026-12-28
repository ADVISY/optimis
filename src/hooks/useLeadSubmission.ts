import { useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { getAttributionForLead } from "@/lib/attribution";

interface LeadData {
  formType: string;
  language: string;
  source: string;
  timestamp: string;
  leadId: string;
  [key: string]: unknown;
}

interface UseLeadSubmissionOptions {
  webhookUrl?: string;
  formType: string;
  /**
   * Si fourni, réutilise cet ID au lieu d'en générer un nouveau.
   * Permet à Zapier de retrouver la fiche initiale (Lookup row + Update row)
   * lors d'une 2e soumission (choix d'offre, demande de rappel, etc.).
   */
  linkToLeadId?: string;
  /**
   * Préfixe personnalisé du leadId (sinon dérivé du formType).
   * Ex. "GROUPE-MUTUEL" pour marquer les leads de la campagne liée dans le Sheet,
   * tout en conservant le formType d'origine (et donc le routage/webhook).
   */
  leadIdPrefix?: string;
}

const EVENT_TYPE_BY_FORM_TYPE: Record<string, string> = {
  "contact-offer": "Offre choisie",
  "contact-call": "Demande de rappel",
  "contact-email": "Demande par email",
  "rdv-domicile": "RDV à domicile",
};

export function useLeadSubmission({ webhookUrl, formType, linkToLeadId, leadIdPrefix }: UseLeadSubmissionOptions) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  // Garde anti double-clic indépendante de setState (qui est asynchrone).
  // Bloque toute 2e soumission tant que la 1ère n'a pas terminé.
  const inFlightRef = useRef(false);
  const { toast } = useToast();
  const { i18n, t } = useTranslation();

  const generateLeadId = () => {
    const prefix = (leadIdPrefix || formType).toUpperCase().replace(/\s+/g, "-");
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  const submitLead = async (formData: Record<string, unknown>) => {
    // Anti double-soumission : si une requête est déjà en cours, ignore.
    if (inFlightRef.current) {
      console.warn("submitLead: already in flight, ignoring duplicate call");
      return null;
    }
    inFlightRef.current = true;
    setIsSubmitting(true);

    // Flatten nested objects for Zapier compatibility
    const flattenObject = (obj: Record<string, unknown>, prefix = ''): Record<string, unknown> => {
      const result: Record<string, unknown> = {};
      for (const key in obj) {
        const newKey = prefix ? `${prefix}_${key}` : key;
        const value = obj[key];
        if (value instanceof Date) {
          // Format dates as DD/MM/YYYY for readability in Google Sheets
          const day = value.getDate().toString().padStart(2, '0');
          const month = (value.getMonth() + 1).toString().padStart(2, '0');
          const year = value.getFullYear().toString();
          result[newKey] = `${day}/${month}/${year}`;
        } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          Object.assign(result, flattenObject(value as Record<string, unknown>, newKey));
        } else {
          result[newKey] = value;
        }
      }
      return result;
    };

    const flatFormData = flattenObject(formData as Record<string, unknown>);

    // Keep payload clean for Zapier/Google Sheets and convert technical codes to readable labels
    const normalizedFormData = { ...flatFormData };

    // Mortgage: translate technical codes
    if (formType === "mortgage") {
      const projectTypeMap: Record<string, string> = {
        acquisition: t("forms.mortgage.projects.acquisition"),
        renewal: t("forms.mortgage.projects.renewal"),
        refinancing: t("forms.mortgage.projects.refinancing"),
      };

      const propertyTypeMap: Record<string, string> = {
        apartment: t("forms.mortgage.propertyTypes.apartment"),
        house: t("forms.mortgage.propertyTypes.house"),
        building: t("forms.mortgage.propertyTypes.building"),
        other: t("forms.mortgage.propertyTypes.other"),
      };

      const statusMap: Record<string, string> = {
        employee: t("forms.pillar3.status.employee"),
        "self-employed": t("forms.pillar3.status.selfEmployed"),
        executive: t("forms.pillar3.status.executive"),
        retired: t("forms.mortgage.status.retired"),
      };

      if (typeof normalizedFormData.projectType === "string") {
        normalizedFormData.projectType = projectTypeMap[normalizedFormData.projectType] ?? normalizedFormData.projectType;
      }

      if (typeof normalizedFormData.propertyType === "string") {
        normalizedFormData.propertyType = propertyTypeMap[normalizedFormData.propertyType] ?? normalizedFormData.propertyType;
      }

      if (typeof normalizedFormData.professionalStatus === "string") {
        normalizedFormData.professionalStatus = statusMap[normalizedFormData.professionalStatus] ?? normalizedFormData.professionalStatus;
      }
    }

    // LPP: convert technical codes to translated labels
    if (formType === "lpp-libre-passage") {
      const objectiveMap: Record<string, string> = {
        find: t("forms.lpp.objectives.find"),
        consolidate: t("forms.lpp.objectives.consolidate"),
      };
      const situationMap: Record<string, string> = {
        employed: t("forms.lpp.situations.employed"),
        "self-employed": t("forms.lpp.situations.selfEmployed"),
        unemployed: t("forms.lpp.situations.unemployed"),
        other: t("forms.lpp.situations.other"),
      };
      const yearsMap: Record<string, string> = {
        "less-10": t("forms.lpp.years.less10"),
        "10-plus": t("forms.lpp.years.plus10"),
        "20-plus": t("forms.lpp.years.plus20"),
        "30-plus": t("forms.lpp.years.plus30"),
      };

      if (typeof normalizedFormData.objective === "string") {
        normalizedFormData.objective = objectiveMap[normalizedFormData.objective] ?? normalizedFormData.objective;
      }
      if (typeof normalizedFormData.situation === "string") {
        normalizedFormData.situation = situationMap[normalizedFormData.situation] ?? normalizedFormData.situation;
      }
      if (typeof normalizedFormData.yearsWorked === "string") {
        normalizedFormData.yearsWorked = yearsMap[normalizedFormData.yearsWorked] ?? normalizedFormData.yearsWorked;
      }
      const workedMap: Record<string, string> = { yes: t("common.yes"), no: t("common.no") };
      if (typeof normalizedFormData.workedInSwitzerland === "string") {
        normalizedFormData.workedInSwitzerland = workedMap[normalizedFormData.workedInSwitzerland] ?? normalizedFormData.workedInSwitzerland;
      }
    }

    // Professional insurance: translate legalForm + combine insuranceTypes
    if (formType === "professional-insurance") {
      const typeLabels: Record<string, string> = {
        insuranceTypes_rcProfessional: t("forms.professionalInsurance.types.rcProfessional"),
        insuranceTypes_lossOfEarnings: t("forms.professionalInsurance.types.lossOfEarnings"),
        insuranceTypes_laa: t("forms.professionalInsurance.types.laa"),
        insuranceTypes_lpp: t("forms.professionalInsurance.types.lpp"),
        insuranceTypes_legalProtection: t("forms.professionalInsurance.types.legalProtection"),
        insuranceTypes_multiRisk: t("forms.professionalInsurance.types.multiRisk"),
      };
      const selected = Object.entries(typeLabels)
        .filter(([key]) => normalizedFormData[key] === true)
        .map(([, label]) => label);
      Object.keys(typeLabels).forEach((key) => delete normalizedFormData[key]);
      normalizedFormData.insuranceTypes = selected.join(", ") || "-";

      const legalFormMap: Record<string, string> = {
        "self-employed": t("forms.professionalInsurance.legalForms.selfEmployed"),
        sarl: t("forms.professionalInsurance.legalForms.sarl"),
        sa: t("forms.professionalInsurance.legalForms.sa"),
        snc: t("forms.professionalInsurance.legalForms.snc"),
      };
      if (typeof normalizedFormData.legalForm === "string") {
        normalizedFormData.legalForm = legalFormMap[normalizedFormData.legalForm] ?? normalizedFormData.legalForm;
      }
    }

    // Real Estate: translate property types, timelines, yes/no
    if (formType === "estimation-immobiliere") {
      const propertyMap: Record<string, string> = {
        apartment: t("forms.realEstate.propertyTypes.apartment"),
        house: t("forms.realEstate.propertyTypes.house"),
        villa: t("forms.realEstate.propertyTypes.villa"),
        commercial: t("forms.realEstate.propertyTypes.commercial"),
        land: t("forms.realEstate.propertyTypes.land"),
      };
      const timelineMap: Record<string, string> = {
        urgent: t("forms.realEstate.timelines.urgent"),
        "3-months": t("forms.realEstate.timelines.threeMonths"),
        "6-months": t("forms.realEstate.timelines.sixMonths"),
        "no-rush": t("forms.realEstate.timelines.noRush"),
      };
      const yesNoMap: Record<string, string> = {
        yes: t("common.yes"),
        no: t("common.no"),
      };
      if (typeof normalizedFormData.propertyType === "string") {
        normalizedFormData.propertyType = propertyMap[normalizedFormData.propertyType] ?? normalizedFormData.propertyType;
      }
      if (typeof normalizedFormData.saleTimeline === "string") {
        normalizedFormData.saleTimeline = timelineMap[normalizedFormData.saleTimeline] ?? normalizedFormData.saleTimeline;
      }
      if (typeof normalizedFormData.hasMandate === "string") {
        normalizedFormData.hasMandate = yesNoMap[normalizedFormData.hasMandate] ?? normalizedFormData.hasMandate;
      }
      if (typeof normalizedFormData.rooms === "string") {
        normalizedFormData.rooms = normalizedFormData.rooms + " " + t("forms.realEstate.rooms");
      }
    }

    // Car Insurance: translate usage, coverage, options
    if (formType === "car-insurance") {
      const usageMap: Record<string, string> = {
        private: t("forms.carInsurance.usagePrivate"),
        professional: t("forms.carInsurance.usageProfessional"),
      };
      const coverageMap: Record<string, string> = {
        rc: t("forms.carInsurance.coverageRC"),
        "rc-partial": t("forms.carInsurance.coveragePartial"),
        "rc-full": t("forms.carInsurance.coverageFull"),
      };
      const boolLabel = (v: unknown) => v === true ? t("common.yes") : t("common.no");

      if (typeof normalizedFormData.usage === "string") {
        normalizedFormData.usage = usageMap[normalizedFormData.usage] ?? normalizedFormData.usage;
      }
      if (typeof normalizedFormData.coverageType === "string") {
        normalizedFormData.coverageType = coverageMap[normalizedFormData.coverageType] ?? normalizedFormData.coverageType;
      }
      // Translate boolean options
      if ("options_glassBreakage" in normalizedFormData) {
        normalizedFormData.options_glassBreakage = boolLabel(normalizedFormData.options_glassBreakage);
      }
      if ("options_assistance" in normalizedFormData) {
        normalizedFormData.options_assistance = boolLabel(normalizedFormData.options_assistance);
      }
      if ("options_replacementVehicle" in normalizedFormData) {
        normalizedFormData.options_replacementVehicle = boolLabel(normalizedFormData.options_replacementVehicle);
      }
      // Format annual km with thousand separator
      if (typeof normalizedFormData.annualKm === "number") {
        normalizedFormData.annualKm = `${normalizedFormData.annualKm.toLocaleString("fr-CH")} km`;
      }
      // Remove obsolete plate field (no longer collected)
      delete normalizedFormData.vehiclePlate;
    }

    // Household Insurance: translate property type, ownership
    if (formType === "household-insurance") {
      const propertyMap: Record<string, string> = {
        apartment: t("forms.mortgage.propertyTypes.apartment"),
        house: t("forms.mortgage.propertyTypes.house"),
      };
      const ownershipMap: Record<string, string> = {
        tenant: t("forms.householdInsurance.tenant"),
        owner: t("forms.householdInsurance.owner"),
      };
      if (typeof normalizedFormData.propertyType === "string") {
        normalizedFormData.propertyType = propertyMap[normalizedFormData.propertyType] ?? normalizedFormData.propertyType;
      }
      if (typeof normalizedFormData.ownershipStatus === "string") {
        normalizedFormData.ownershipStatus = ownershipMap[normalizedFormData.ownershipStatus] ?? normalizedFormData.ownershipStatus;
      }
    }

    // Legal Protection: translate coverage type, household size, coverage areas
    if (formType === "legal-protection") {
      const coverageTypeMap: Record<string, string> = {
        complete: t("forms.legalProtection.types.complete"),
        traffic: t("forms.legalProtection.types.traffic"),
        custom: t("forms.legalProtection.types.custom"),
      };
      const householdMap: Record<string, string> = {
        "1": t("forms.legalProtection.single"),
        "2": t("forms.legalProtection.couple"),
        family: t("forms.legalProtection.family"),
      };
      const boolLabel = (v: unknown) => v === true ? t("common.yes") : t("common.no");

      if (typeof normalizedFormData.coverageType === "string") {
        normalizedFormData.coverageType = coverageTypeMap[normalizedFormData.coverageType] ?? normalizedFormData.coverageType;
      }
      if (typeof normalizedFormData.householdSize === "string") {
        normalizedFormData.householdSize = householdMap[normalizedFormData.householdSize] ?? normalizedFormData.householdSize;
      }
      // Translate boolean coverage areas
      const areaKeys = ["coverageAreas_traffic", "coverageAreas_private", "coverageAreas_work", "coverageAreas_property", "coverageAreas_tenant"];
      areaKeys.forEach((key) => {
        if (key in normalizedFormData) {
          normalizedFormData[key] = boolLabel(normalizedFormData[key]);
        }
      });
    }

    // Termination: translate contract type and combine cancellation reasons
    if (formType === "termination") {
      const contractMap: Record<string, string> = {
        health: t("forms.termination.types.health"),
        car: t("forms.termination.types.car"),
        household: t("forms.termination.types.household"),
        legal: t("forms.termination.types.legal"),
        life: t("forms.termination.types.life"),
        other: t("forms.termination.types.other"),
      };
      if (typeof normalizedFormData.contractType === "string") {
        normalizedFormData.contractType = contractMap[normalizedFormData.contractType] ?? normalizedFormData.contractType;
      }

      const reasonMap: Record<string, string> = {
        tooExpensive: t("forms.termination.reasons.tooExpensive"),
        poorService: t("forms.termination.reasons.poorService"),
        poorReimbursement: t("forms.termination.reasons.poorReimbursement"),
      };
      if (Array.isArray(normalizedFormData.cancellationReasons)) {
        normalizedFormData.cancellationReasons = normalizedFormData.cancellationReasons
          .map((r) => reasonMap[String(r)] ?? String(r))
          .join(", ");
      }
    }

    // Partner: translate budget, sector, salesForce
    if (formType === "partner") {
      const budgetMap: Record<string, string> = {
        "less-3000": t("partner.budgets.less3000", "Moins de CHF 3'000"),
        "3000-5000": t("partner.budgets.3000to5000", "CHF 3'000 – 5'000"),
        "5000-10000": t("partner.budgets.5000to10000", "CHF 5'000 – 10'000"),
        "10000-plus": t("partner.budgets.10000plus", "Plus de CHF 10'000"),
      };
      const sectorMap: Record<string, string> = {
        insurance: t("partner.sectors.insurance", "Assurance"),
        "real-estate": t("partner.sectors.realEstate", "Immobilier"),
        finance: t("partner.sectors.finance", "Finance"),
        telecom: t("partner.sectors.telecom", "Télécom"),
        other: t("partner.sectors.other", "Autre"),
      };
      const salesMap: Record<string, string> = {
        "1": "1 commercial",
        "2-5": "2 – 5 commerciaux",
        "6-10": "6 – 10 commerciaux",
        "11-20": "11 – 20 commerciaux",
        "20-plus": "20+ commerciaux",
      };
      if (typeof normalizedFormData.budget === "string") {
        normalizedFormData.budget = budgetMap[normalizedFormData.budget] ?? normalizedFormData.budget;
      }
      if (typeof normalizedFormData.sector === "string") {
        normalizedFormData.sector = sectorMap[normalizedFormData.sector] ?? normalizedFormData.sector;
      }
      if (typeof normalizedFormData.salesForce === "string") {
        normalizedFormData.salesForce = salesMap[normalizedFormData.salesForce] ?? normalizedFormData.salesForce;
      }
    }

    // Premier Achat (landing "devenir propriétaire") : convertit les codes de
    // qualification en libellés lisibles pour le Sheet / Zapier. Le statut de
    // distribution et l'âge brut sont calculés côté formulaire et passés tels quels.
    if (formType === "premier-achat") {
      const yesNoMap: Record<string, string> = {
        yes: t("common.yes"),
        no: t("common.no"),
      };
      const incomeMap: Record<string, string> = {
        "less-6000": t("forms.premierAchat.incomeLess6000", "Moins de 6'000 CHF"),
        "6000-8000": t("forms.premierAchat.income6000to8000", "6'000 – 8'000 CHF"),
        "more-8000": t("forms.premierAchat.incomeMore8000", "Plus de 8'000 CHF"),
      };
      const horizonMap: Record<string, string> = {
        soon: t("forms.premierAchat.horizonSoon", "D'ici 1 an"),
        "1-3-years": t("forms.premierAchat.horizon1to3", "Dans 1 à 3 ans"),
        exploring: t("forms.premierAchat.horizonExploring", "Je me renseigne"),
      };
      const savingsMap: Record<string, string> = {
        yes: t("forms.premierAchat.savingsYes", "Oui"),
        no: t("forms.premierAchat.savingsNo", "Non"),
        unsure: t("forms.premierAchat.savingsUnsure", "Je ne sais pas"),
      };
      if (typeof normalizedFormData.isRenter === "string") {
        normalizedFormData.isRenter = yesNoMap[normalizedFormData.isRenter] ?? normalizedFormData.isRenter;
      }
      if (typeof normalizedFormData.incomeRange === "string") {
        normalizedFormData.incomeRange = incomeMap[normalizedFormData.incomeRange] ?? normalizedFormData.incomeRange;
      }
      if (typeof normalizedFormData.purchaseHorizon === "string") {
        normalizedFormData.purchaseHorizon = horizonMap[normalizedFormData.purchaseHorizon] ?? normalizedFormData.purchaseHorizon;
      }
      if (typeof normalizedFormData.hasSavings === "string") {
        normalizedFormData.hasSavings = savingsMap[normalizedFormData.hasSavings] ?? normalizedFormData.hasSavings;
      }
    }

    // Rename fields to clean French labels for Google Sheets
    const fieldLabels: Record<string, Record<string, string>> = {
      // Common fields (applied to all forms)
      _common: {
        firstName: "Prénom",
        lastName: "Nom",
        email: "Email",
        phone: "Téléphone",
        canton: "Canton",
        postalCode: "Code postal",
        formType: "Type de formulaire",
        language: "Langue",
        source: "Source",
        pageUrl: "URL de la page",
        timestamp: "Date et heure",
        leadId: "ID du lead",
      },
      "health-insurance": {
        hasCurrentInsurance: "Assurance actuelle",
        currentInsurer: "Assureur actuel",
        familySituation: "Situation familiale",
        birthDate: "Date de naissance",
        lamalModel: "Modèle LAMal",
        franchise: "Franchise",
        accidentCoverage: "Couverture accident",
        complementaryTier: "Niveau complémentaire",
        complementary_dental: "Complémentaire dentaire",
        complementary_hospitalization: "Complémentaire hospitalisation",
        complementary_glasses: "Complémentaire lunettes",
        complementary_alternativeMedicine: "Complémentaire médecine alternative",
        complementary_worldwide: "Complémentaire monde entier",
        availability: "Disponibilité",
      },
      "car-insurance": {
        vehiclePlate: "Plaque d'immatriculation",
        vehicleBrand: "Marque du véhicule",
        vehicleModel: "Modèle du véhicule",
        vehicleYear: "Année du véhicule",
        usage: "Utilisation",
        annualKm: "Km annuels",
        driverBirthDate: "Date de naissance du conducteur",
        licenseYear: "Année du permis",
        accidentsLast5Years: "Accidents (5 dernières années)",
        coverageType: "Type de couverture",
        options_glassBreakage: "Option bris de glace",
        options_assistance: "Option assistance",
        options_replacementVehicle: "Option véhicule de remplacement",
      },
      "household-insurance": {
        propertyType: "Type de bien",
        ownershipStatus: "Statut de propriété",
        livingSpace: "Surface habitable",
        numberOfRooms: "Nombre de pièces",
        propertyValue: "Valeur du bien",
      },
      "legal-protection": {
        coverageType: "Type de couverture",
        coverageAreas_traffic: "Couverture circulation",
        coverageAreas_private: "Couverture privée",
        coverageAreas_work: "Couverture travail",
        coverageAreas_property: "Couverture propriété",
        coverageAreas_tenant: "Couverture locataire",
        householdSize: "Taille du ménage",
      },
      "pillar-3a": {
        hasExistingPillar3: "3ème pilier existant",
        existingProvider: "Prestataire actuel",
        objective: "Objectif",
        age: "Âge",
        professionalStatus: "Statut professionnel",
        incomeRange: "Tranche de revenu",
        savingsAmount: "Montant d'épargne",
        investmentHorizon: "Horizon de placement",
        riskProfile: "Profil de risque",
        contributionLevel: "Versement 3a actuel",
        estimatedTaxSaving: "Économie d'impôt estimée",
        ageRange: "Tranche d'âge",
        funnel: "Tunnel",
      },
      "premier-achat": {
        // NB: on NE renomme PAS `age` (clé technique lue par l'edge + le trigger
        // pour peupler la colonne `age` et appliquer la règle âge > 63).
        isRenter: "Locataire actuellement",
        incomeRange: "Revenu mensuel brut du ménage",
        purchaseHorizon: "Horizon d'achat",
        hasSavings: "Épargne déjà en cours",
        birthYear: "Année de naissance",
        statutDistribution: "Statut de distribution",
        motifNonDistribution: "Motif non-distribution",
      },
      "rdv-domicile": {
        // RDV physique à domicile pris depuis la page merci (2e soumission
        // rattachée au lead d'origine via linkToLeadId).
        address: "Adresse",
        city: "Ville",
        rdvDate: "Date de RDV souhaitée",
        rdvTime: "Heure du RDV",
        rdvLieu: "Lieu du RDV (domicile)",
        rdvStart: "Début RDV (agenda)",
        rdvEnd: "Fin RDV (agenda)",
        rdvTitre: "Titre RDV",
        rdvDescription: "Description RDV",
        produitOrigine: "Produit d'origine",
        leadOrigine: "Lead d'origine",
      },
      mortgage: {
        projectType: "Type de projet",
        propertyType: "Type de bien",
        propertyValue: "Valeur du bien",
        commune: "Commune",
        numberOfBorrowers: "Nombre d'emprunteurs",
        professionalStatus: "Statut professionnel",
        incomeRange: "Tranche de revenu",
        ownFundsRange: "Fonds propres",
      },
      "professional-insurance": {
        insuranceTypes: "Types d'assurance",
        activityType: "Type d'activité",
        legalForm: "Forme juridique",
        employeesCount: "Nombre d'employés",
        revenue: "Chiffre d'affaires annuel",
        contractStartDate: "Date de début de contrat",
        message: "Message",
      },
      "lpp-libre-passage": {
        workedInSwitzerland: "A travaillé en Suisse",
        objective: "Objectif",
        situation: "Situation actuelle",
        yearsWorked: "Années travaillées en Suisse",
        birthDate: "Date de naissance",
      },
      "estimation-immobiliere": {
        address: "Adresse du bien",
        propertyType: "Type de bien",
        rooms: "Nombre de pièces",
        surface: "Surface (m²)",
        saleTimeline: "Délai de vente",
        hasMandate: "Mandat agence signé",
      },
      subsidy: {
        birthDate: "Date de naissance",
        householdSize: "Composition du ménage",
        hasCurrentInsurance: "Assurance actuelle",
        currentInsurer: "Assureur actuel",
        currentDeductible: "Franchise actuelle",
        incomeRange: "Revenu annuel",
        specialSituation: "Situation particulière",
      },
      "declaration-impot": {
        maritalStatus: "Situation maritale",
        birthYear: "Année de naissance",
        hasChildren: "Enfants à charge",
        childrenCount: "Nombre d'enfants",
        professionalSituation: "Situation professionnelle",
        isOwner: "Propriétaire",
        hasRenovation: "Travaux / rénovation",
        hasLppBuyback: "Rachat LPP",
        hasThirdPillar: "3e pilier",
        incomeOver120k: "Revenu > 120'000 CHF",
      },
      "prenatal-insurance": {
        dueDate: "Date prévue d'accouchement",
        canton: "Canton",
        postalCode: "Code postal",
        coverageLevel: "Niveau de couverture",
        coverageDetails: "Détail couverture",
        lamalModel: "Modèle LAMal",
        childDeductible: "Franchise enfant",
        childDental: "Soins dentaires enfant",
        motherHasInsurance: "Maman a déjà une assurance",
        motherInsurer: "Assureur actuel de la maman",
      },
      termination: {
        contractType: "Type de contrat",
        currentInsurer: "Assureur actuel",
        terminationDate: "Date de résiliation",
        cancellationReasons: "Motif(s) de résiliation",
        firstName: "Prénom",
        lastName: "Nom",
        birthDate: "Date de naissance",
        address: "Adresse",
        city: "Ville",
      },
      "complementary-insurance": {
        besoins: "Besoins prioritaires",
        assuranceComplementaireActuelle: "Assurance complémentaire actuelle",
        assureurActuel: "Assureur actuel",
        clientDepuis: "Client depuis (année)",
        etatDeSante: "État de santé",
        situationFamiliale: "Situation familiale",
        dateDeNaissance: "Date de naissance",
      },
      partner: {
        budget: "Budget mensuel",
        sector: "Secteur d'activité",
        companyName: "Entreprise",
        salesForce: "Force de vente",
      },
      "contact-call": {
        offerDetails_companyName: "Assureur choisi",
        offerDetails_coverageType: "Type de couverture",
        offerDetails_monthlyPrice: "Prime mensuelle (CHF)",
        offerDetails_id: "ID de l'offre",
        preferredTime: "Horaire de rappel",
        message: "Message",
        requestType: "Type de demande",
      },
      "contact-email": {
        offerDetails_companyName: "Assureur choisi",
        offerDetails_coverageType: "Type de couverture",
        offerDetails_monthlyPrice: "Prime mensuelle (CHF)",
        offerDetails_id: "ID de l'offre",
        message: "Message",
        requestType: "Type de demande",
      },
      "contact-offer": {
        offerDetails_companyName: "Assureur choisi",
        offerDetails_coverageType: "Type de couverture",
        offerDetails_monthlyPrice: "Prime mensuelle (CHF)",
        offerDetails_id: "ID de l'offre",
        preferredTime: "Horaire de rappel",
        message: "Message",
        requestType: "Type de demande",
      },
    };

    // German label overrides (per language)
    const fieldLabelsDE: Record<string, Record<string, string>> = {
      _common: {
        firstName: "Vorname",
        lastName: "Nachname",
        email: "E-Mail",
        phone: "Telefon",
        canton: "Kanton",
        postalCode: "Postleitzahl",
        formType: "Formulartyp",
        language: "Sprache",
        source: "Quelle",
        pageUrl: "Seiten-URL",
        timestamp: "Datum und Uhrzeit",
        leadId: "Lead-ID",
      },
      "car-insurance": {
        vehicleBrand: "Fahrzeugmarke",
        vehicleModel: "Fahrzeugmodell",
        vehicleYear: "Baujahr",
        usage: "Nutzung",
        annualKm: "Jährliche Kilometer",
        driverBirthDate: "Geburtsdatum des Fahrers",
        licenseYear: "Jahr des Führerscheins",
        accidentsLast5Years: "Unfälle (letzte 5 Jahre)",
        coverageType: "Deckungsart",
        options_glassBreakage: "Option Glasbruch",
        options_assistance: "Option Pannenhilfe",
        options_replacementVehicle: "Option Ersatzfahrzeug",
      },
      termination: {
        contractType: "Vertragstyp",
        currentInsurer: "Aktueller Versicherer",
        terminationDate: "Kündigungsdatum",
        cancellationReasons: "Kündigungsgrund/-gründe",
        firstName: "Vorname",
        lastName: "Nachname",
        birthDate: "Geburtsdatum",
        address: "Adresse",
        city: "Ort",
      },
    };

    // Apply field renaming (language-aware)
    const lang = i18n.language?.toLowerCase().slice(0, 2) || "fr";
    const overrides = lang === "de" ? fieldLabelsDE : {};
    const formLabels = {
      ...fieldLabels._common,
      ...(fieldLabels[formType] || {}),
      ...(overrides._common || {}),
      ...(overrides[formType] || {}),
    };
    const renamedData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(normalizedFormData)) {
      const label = formLabels[key] || key;
      renamedData[label] = value;
    }

    // UN SEUL leadId par soumission, partagé avec Meta/TikTok comme eventID
    // pour permettre la déduplication browser <-> serveur (CAPI future).
    // Si linkToLeadId est fourni (2e soumission depuis la modale d'offre), on
    // réutilise l'ID initial pour que Zapier puisse mettre à jour la fiche.
    const leadId = linkToLeadId || generateLeadId();
    const eventType = EVENT_TYPE_BY_FORM_TYPE[formType] || "Lead initial";
    const attribution = getAttributionForLead();

    const leadData: LeadData = {
      ...renamedData as Record<string, unknown>,
      ...attribution,
      "Type d'événement": eventType,
      "Type de formulaire": formType,
      "Langue": i18n.language,
      "Source": document.referrer || "direct",
      "URL de la page": window.location.href,
      "Date et heure": (() => {
        const now = new Date();
        const day = now.getDate().toString().padStart(2, '0');
        const month = (now.getMonth() + 1).toString().padStart(2, '0');
        const year = now.getFullYear();
        const hours = now.getHours().toString().padStart(2, '0');
        const minutes = now.getMinutes().toString().padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}`;
      })(),
      "ID du lead": leadId,
      formType, // Keep for edge function routing
      language: i18n.language,
      leadId,
      timestamp: new Date().toISOString(),
      webhookUrl: webhookUrl,
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
    } as unknown as LeadData;

    console.log("Lead data to submit:", leadData);

    try {
      // Use Edge Function to submit lead (proper server-side request)
      // Coupure réseau ou panne serveur (5xx) : on réessaie avec le même leadId
      // avant d'afficher une erreur. Un refus (4xx) n'est pas réessayé.
      let { data, error } = await supabase.functions.invoke('submit-lead', {
        body: leadData,
      });
      for (const delay of [1000, 2500]) {
        const status = (error as { context?: { status?: number } } | null)?.context?.status;
        if (!error || (status !== undefined && status < 500)) break;
        await new Promise((resolve) => setTimeout(resolve, delay));
        ({ data, error } = await supabase.functions.invoke('submit-lead', {
          body: leadData,
        }));
      }

      if (error) {
        console.error("Error from submit-lead function:", error);
        throw error;
      }

      console.log("Lead submitted successfully:", data);

      // On mémorise le dernier leadId pour que la page de remerciement
      // (ThankYou / MerciHypotheque / MerciLpp / etc.) puisse déclencher
      // les pixels Meta `Lead` et TikTok `CompleteRegistration` au chargement
      // de la page d'atterrissage post-soumission, avec un eventID stable
      // pour dédup future via CAPI / Events API.
      try {
        sessionStorage.setItem("last_lead_id", leadId);
        sessionStorage.setItem("last_lead_form_type", formType);
        // Snapshot des coordonnées pour pré-remplir le bloc « RDV à domicile »
        // sur la page merci (rechargement complet → l'état React est perdu).
        // Le formulaire RDV lui-même (2e soumission) ne réécrit pas le snapshot.
        if (formType !== "rdv-domicile") {
          const pick = (k: string) => flatFormData[k] ?? flatFormData[`contact_${k}`];
          const contactSnapshot = {
            firstName: pick("firstName"),
            lastName: pick("lastName"),
            email: pick("email"),
            phone: pick("phone"),
            postalCode: pick("postalCode"),
            canton: pick("canton"),
            formType,
            leadId,
            language: i18n.language,
          };
          sessionStorage.setItem("last_lead_contact", JSON.stringify(contactSnapshot));
          // Toutes les infos du lead (libellés FR déjà propres) → pour composer
          // une description RDV complète sur la page merci.
          sessionStorage.setItem("last_lead_details", JSON.stringify(renamedData));
        }
      } catch (err) {
        console.warn("Unable to persist lead id for tracking", err);
      }

      toast({
        title: t("forms.successTitle"),
        description: t("forms.successDescription"),
      });
      setIsSubmitted(true);
      return leadData;
    } catch (error) {
      console.error("Error submitting lead:", error);
      toast({
        title: t("forms.errorTitle"),
        description: t("forms.errorDescription"),
        variant: "destructive",
      });
      setIsSubmitted(false);
      return null;
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    isSubmitting,
    isSubmitted,
    submitLead,
  };
}
