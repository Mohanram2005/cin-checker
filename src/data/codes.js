// Lookup tables only. No logic lives here, so a new MCA code is a one-line change.
// Sources and open doubts are listed in the README under "Where the rules come from".

// CIN characters 7-8. The code really names the Registrar of Companies (ROC) office,
// so a few states have more than one. `from` is the first year a code was issued.
export const STATES = {
  AN: { name: "Andaman and Nicobar Islands" },
  AP: { name: "Andhra Pradesh" },
  AR: { name: "Arunachal Pradesh" },
  AS: { name: "Assam" },
  BR: { name: "Bihar" },
  CH: { name: "Chandigarh" },
  CT: { name: "Chhattisgarh" },
  DN: { name: "Dadra and Nagar Haveli" },
  DD: { name: "Daman and Diu" },
  DL: { name: "Delhi" },
  DC: { name: "Delhi", office: "ROC Delhi II", from: 2026 },
  GA: { name: "Goa" },
  GJ: { name: "Gujarat" },
  HR: { name: "Haryana" },
  HP: { name: "Himachal Pradesh" },
  JK: { name: "Jammu and Kashmir" },
  JH: { name: "Jharkhand" },
  KA: { name: "Karnataka" },
  KL: { name: "Kerala" },
  LH: { name: "Ladakh" },
  LD: { name: "Lakshadweep" },
  MP: { name: "Madhya Pradesh" },
  MH: { name: "Maharashtra" },
  PN: { name: "Maharashtra", office: "ROC Pune" },
  MR: { name: "Maharashtra", office: "ROC Mumbai II", from: 2026 },
  ME: { name: "Maharashtra", office: "ROC Nagpur", from: 2026 },
  MN: { name: "Manipur" },
  ML: { name: "Meghalaya" },
  MZ: { name: "Mizoram" },
  NL: { name: "Nagaland" },
  OR: { name: "Odisha" },
  OD: { name: "Odisha" },
  PY: { name: "Puducherry" },
  PB: { name: "Punjab" },
  RJ: { name: "Rajasthan" },
  SK: { name: "Sikkim" },
  TN: { name: "Tamil Nadu" },
  TZ: { name: "Tamil Nadu", office: "ROC Coimbatore" },
  TG: { name: "Telangana" },
  TS: { name: "Telangana" },
  TR: { name: "Tripura" },
  UP: { name: "Uttar Pradesh" },
  UW: { name: "Uttar Pradesh", office: "ROC Uttar Pradesh II", from: 2026 },
  UR: { name: "Uttarakhand" },
  UT: { name: "Uttarakhand" },
  WB: { name: "West Bengal" },
  WR: { name: "West Bengal", office: "ROC Kolkata II", from: 2026 },
};

// Codes people carry over from vehicle plates or GST, which CINs write differently.
export const STATE_HINTS = {
  UK: "Uttarakhand is UR or UT in a CIN.",
  CG: "Chhattisgarh is CT in a CIN.",
  LA: "Ladakh is LH in a CIN.",
};

// CIN characters 13-15. `closely` marks types that normally cannot list shares.
export const COMPANY_TYPES = {
  PLC: { name: "Public limited company" },
  PTC: { name: "Private limited company", closely: true },
  OPC: { name: "One-person company", closely: true },
  GOI: { name: "Government company", detail: "Central government" },
  SGC: { name: "Government company", detail: "State government" },
  NPL: { name: "Not-for-profit company", detail: "Section 8", closely: true },
  FLC: { name: "Public company", detail: "Subsidiary of a foreign company" },
  FTC: { name: "Private company", detail: "Subsidiary of a foreign company", closely: true },
  GAP: { name: "Public company", detail: "Limited by guarantee" },
  GAT: { name: "Private company", detail: "Limited by guarantee", closely: true },
  ULL: { name: "Public company", detail: "Unlimited liability" },
  ULT: { name: "Private company", detail: "Unlimited liability", closely: true },
};

// Common wrong spellings that have exactly one sensible correction.
export const TYPE_FIXES = { PVT: "PTC", PCT: "PTC", PUB: "PLC", PCL: "PLC" };
