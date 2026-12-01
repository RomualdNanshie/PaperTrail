export const services = [
  {
    code: "national_id",
    name: "National identity card",
    office: "identity-office",
    description: "Start or follow a national identity card request.",
    guidance: "Starter checklist only. The identity office must confirm current requirements and arrange biometric capture.",
    requiredDocuments: [
      { type: "birth_certificate", label: "Birth certificate or certified extract" },
      { type: "identity_photo", label: "Recent passport-style photo" }
    ],
    optionalDocuments: [
      { type: "existing_id_or_loss_declaration", label: "Existing ID card or loss declaration (renewal/replacement)" },
      { type: "nationality_proof", label: "Additional proof of nationality, if requested" }
    ]
  },
  {
    code: "birth_certificate",
    name: "Birth certificate",
    office: "civil-registry",
    description: "Request a birth record or a certified copy.",
    guidance: "Requirements vary for a timely declaration, late declaration, or copy request. The civil-status registrar must confirm the checklist.",
    requiredDocuments: [
      { type: "identity_photo", label: "Recent photo of the applicant" },
      { type: "birth_notification", label: "Birth notification or existing extract, if available" },
      { type: "parent_identity", label: "Identity document for the parent or applicant" }
    ],
    optionalDocuments: [
      { type: "marriage_or_family_record", label: "Marriage or family record, if available" },
      { type: "court_judgment", label: "Court judgment for a late declaration, if applicable" }
    ]
  },
  {
    code: "land_title",
    name: "Land title / land paper",
    office: "land-registry",
    description: "Submit a land-title, registration, or land-record request.",
    guidance: "Land procedures and supporting evidence vary by parcel and procedure. The competent land office must confirm this checklist.",
    requiredDocuments: [
      { type: "identity_photo", label: "Recent photo of the applicant" },
      { type: "identity_document", label: "Applicant identity document" },
      { type: "parcel_information", label: "Parcel location, plan, or cadastral reference" },
      { type: "ownership_evidence", label: "Available deed, title, allocation, or other ownership evidence" }
    ],
    optionalDocuments: [
      { type: "survey_plan", label: "Survey or boundary plan" },
      { type: "tax_or_fee_receipt", label: "Tax or fee receipt, if applicable" },
      { type: "notarial_document", label: "Notarial or transaction document, if applicable" }
    ]
  },
  {
    code: "location_permit",
    name: "Shop or building location permit",
    office: "council",
    description: "Ask the local authority about permission to establish a shop or carry out building work at a location.",
    guidance: "The permit type and checklist vary by council, zoning, and whether the request is for a shop or construction. The council must confirm this checklist.",
    requiredDocuments: [
      { type: "identity_photo", label: "Recent photo of the applicant" },
      { type: "identity_document", label: "Applicant identity document" },
      { type: "site_evidence", label: "Land title, lease, or owner authorization for the site" },
      { type: "site_plan", label: "Site plan and address/location details" }
    ],
    optionalDocuments: [
      { type: "building_plans", label: "Architectural/building plans (construction requests)" },
      { type: "business_documents", label: "Business registration or trade documents (shop requests)" },
      { type: "technical_clearance", label: "Technical or environmental clearance, if requested" }
    ]
  }
];

export function getService(code) {
  return services.find((service) => service.code === code);
}

export function getMissingDocuments(service, uploadedTypes) {
  const uploaded = new Set(uploadedTypes);
  return service.requiredDocuments.filter((document) => !uploaded.has(document.type));
}
