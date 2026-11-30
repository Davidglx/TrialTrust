import type { SyntheticCase } from '../../types/workspace';
export const syntheticCases: SyntheticCase[] = [
  {
    id: 'metabolic',
    label: 'Metabolic health',
    condition: 'Type 2 diabetes',
    description: 'An absent lab result to follow through screening.',
    text: '55 years old\nType 2 diabetes diagnosed in 2018\nHbA1c 8.2 percent, measured this month\nTaking metformin\nNo kidney-function laboratory result has been supplied.',
  },
  {
    id: 'respiratory',
    label: 'Respiratory care',
    condition: 'Asthma',
    description: 'Documented asthma with a recent lung-function result.',
    text: '34 years old\nAsthma diagnosed in 2012\nDaily inhaled corticosteroid and rescue albuterol\nFEV1 76 percent predicted, measured this month\nNo smoking history reported\nTwo asthma exacerbations in the past year.',
  },
  {
    id: 'oncology',
    label: 'Oncology',
    condition: 'Breast cancer',
    description: 'A diagnosis with treatment details still needed.',
    text: '49 years old\nBreast cancer diagnosed this year\nPathology describes invasive ductal carcinoma\nHormone-receptor and HER2 results have not been supplied\nTreatment history and current performance status are not documented.',
  },
];
