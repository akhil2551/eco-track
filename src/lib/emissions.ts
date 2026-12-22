export type EmissionCategory = 'transport' | 'food' | 'energy';

export interface ActivityFactor {
  key: string;
  category: EmissionCategory;
  label: string;
  unit: string;
  factorKgPerUnit: number;
  defaultQuantity: number;
  description: string;
  source: string;
}

export const CATEGORY_META: Record<
  EmissionCategory,
  { label: string; color: string; softBg: string; description: string }
> = {
  transport: {
    label: 'Transportation',
    color: '#2C628A',
    softBg: '#EDF3F8',
    description: 'Daily commutes, rail, road travel, and flights.',
  },
  food: {
    label: 'Food Consumption',
    color: '#B97A1B',
    softBg: '#F9F3E8',
    description: 'Meals and dietary staples by average lifecycle footprint.',
  },
  energy: {
    label: 'Household Energy',
    color: '#16805A',
    softBg: '#E9F4EF',
    description: 'Grid electricity, heating fuel, gas, and renewables.',
  },
};

// Synchronized verbatim with firebase-blueprint.json limits
export const BLUEPRINT_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  EMAIL_MAX: 120,
  PHOTO_URL_MAX: 500,
  REGION_MAX: 64,
  ACTIVITY_LABEL_MAX: 100,
  NOTES_MAX: 240,
  SOURCE_MAX: 60,
  REC_TITLE_MAX: 120,
  REC_SUMMARY_MAX: 500,
  REC_STEP_MAX: 200,
  REC_STEPS_MAX: 5,
  BADGE_TITLE_MAX: 80,
  BADGE_DESC_MAX: 200,
  MONTHLY_BUDGET_MIN: 20,
  MONTHLY_BUDGET_MAX: 5000,
  DAILY_BUDGET_MIN: 1,
  DAILY_BUDGET_MAX: 200,
  QUANTITY_MAX: 100000,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

// Calibrated EPA 2024 / UK DEFRA GHG Conversion Factors (kg CO2e per unit)
export const ACTIVITY_FACTORS: ActivityFactor[] = [
  // Transportation
  {
    key: 'car_petrol',
    category: 'transport',
    label: 'Gasoline Car',
    unit: 'km',
    factorKgPerUnit: 0.171,
    defaultQuantity: 18,
    description: 'Average passenger petrol vehicle (tailpipe + well-to-tank).',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'car_diesel',
    category: 'transport',
    label: 'Diesel Car',
    unit: 'km',
    factorKgPerUnit: 0.168,
    defaultQuantity: 20,
    description: 'Average passenger diesel vehicle.',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'car_hybrid',
    category: 'transport',
    label: 'Hybrid Car',
    unit: 'km',
    factorKgPerUnit: 0.112,
    defaultQuantity: 20,
    description: 'Self-charging hybrid passenger vehicle.',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'car_ev',
    category: 'transport',
    label: 'Electric Vehicle (EV)',
    unit: 'km',
    factorKgPerUnit: 0.047,
    defaultQuantity: 25,
    description: 'Battery EV charged on an average mixed electricity grid.',
    source: 'EPA / IEA 2024',
  },
  {
    key: 'bus_city',
    category: 'transport',
    label: 'City Bus',
    unit: 'km',
    factorKgPerUnit: 0.089,
    defaultQuantity: 12,
    description: 'Local public transit bus per passenger-km.',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'rail_metro',
    category: 'transport',
    label: 'Metro / Rail',
    unit: 'km',
    factorKgPerUnit: 0.035,
    defaultQuantity: 16,
    description: 'Commuter rail or subway per passenger-km.',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'motorcycle',
    category: 'transport',
    label: 'Motorcycle',
    unit: 'km',
    factorKgPerUnit: 0.113,
    defaultQuantity: 14,
    description: 'Average gasoline motorcycle.',
    source: 'EPA 2024 Hub',
  },
  {
    key: 'flight_short',
    category: 'transport',
    label: 'Short-Haul Flight',
    unit: 'km',
    factorKgPerUnit: 0.156,
    defaultQuantity: 450,
    description: 'Economy domestic/regional flight with radiative forcing.',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'flight_long',
    category: 'transport',
    label: 'Long-Haul Flight',
    unit: 'km',
    factorKgPerUnit: 0.195,
    defaultQuantity: 2000,
    description: 'Economy international flight (>3,700 km).',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'bike_walk',
    category: 'transport',
    label: 'Bicycle / Walking',
    unit: 'km',
    factorKgPerUnit: 0.0,
    defaultQuantity: 6,
    description: 'Zero-tailpipe active commuting.',
    source: 'IPCC Zero Direct',
  },

  // Food Consumption
  {
    key: 'meal_beef',
    category: 'food',
    label: 'Beef Meal',
    unit: 'meal',
    factorKgPerUnit: 6.4,
    defaultQuantity: 1,
    description: 'Standard portion (~150g cooked beef plus sides).',
    source: 'Poore & Nemecek',
  },
  {
    key: 'meal_lamb',
    category: 'food',
    label: 'Lamb Meal',
    unit: 'meal',
    factorKgPerUnit: 5.2,
    defaultQuantity: 1,
    description: 'Standard portion (~150g cooked lamb plus sides).',
    source: 'Poore & Nemecek',
  },
  {
    key: 'meal_pork',
    category: 'food',
    label: 'Pork Meal',
    unit: 'meal',
    factorKgPerUnit: 2.1,
    defaultQuantity: 1,
    description: 'Standard portion (~150g pork plus sides).',
    source: 'Poore & Nemecek',
  },
  {
    key: 'meal_poultry',
    category: 'food',
    label: 'Poultry / Chicken Meal',
    unit: 'meal',
    factorKgPerUnit: 1.5,
    defaultQuantity: 1,
    description: 'Standard portion (~150g chicken plus sides).',
    source: 'Poore & Nemecek',
  },
  {
    key: 'meal_fish',
    category: 'food',
    label: 'Fish / Seafood Meal',
    unit: 'meal',
    factorKgPerUnit: 1.8,
    defaultQuantity: 1,
    description: 'Standard portion of farmed or wild-caught fish.',
    source: 'Poore & Nemecek',
  },
  {
    key: 'meal_vegetarian',
    category: 'food',
    label: 'Vegetarian Meal',
    unit: 'meal',
    factorKgPerUnit: 0.9,
    defaultQuantity: 1,
    description: 'Plant-based meal with moderate dairy or eggs.',
    source: 'Poore & Nemecek',
  },
  {
    key: 'meal_vegan',
    category: 'food',
    label: 'Vegan Meal',
    unit: 'meal',
    factorKgPerUnit: 0.45,
    defaultQuantity: 1,
    description: '100% plant-based meal (legumes, grains, vegetables).',
    source: 'Poore & Nemecek',
  },
  {
    key: 'dairy_serving',
    category: 'food',
    label: 'Dairy (Milk / Cheese)',
    unit: 'serving',
    factorKgPerUnit: 0.85,
    defaultQuantity: 2,
    description: 'Glass of cow milk, yogurt cup, or cheese serving.',
    source: 'FAO / OurWorld',
  },

  // Household Energy
  {
    key: 'grid_electricity',
    category: 'energy',
    label: 'Grid Electricity',
    unit: 'kWh',
    factorKgPerUnit: 0.386,
    defaultQuantity: 12,
    description: 'Average mixed-source residential grid power.',
    source: 'EPA eGRID 2024',
  },
  {
    key: 'natural_gas',
    category: 'energy',
    label: 'Natural Gas Heating',
    unit: 'kWh',
    factorKgPerUnit: 0.183,
    defaultQuantity: 18,
    description: 'Gas furnace, boiler, or stovetop consumption.',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'heating_oil',
    category: 'energy',
    label: 'Heating Oil',
    unit: 'L',
    factorKgPerUnit: 2.54,
    defaultQuantity: 5,
    description: 'Domestic kerosene or fuel oil for home heating.',
    source: 'DEFRA 2024 GHG',
  },
  {
    key: 'lpg_cylinder',
    category: 'energy',
    label: 'LPG / Propane',
    unit: 'kg',
    factorKgPerUnit: 2.98,
    defaultQuantity: 1,
    description: 'Liquefied petroleum gas used for cooking or heating.',
    source: 'EPA 2024 Hub',
  },
  {
    key: 'renewable_electricity',
    category: 'energy',
    label: 'Solar / Renewable Power',
    unit: 'kWh',
    factorKgPerUnit: 0.025,
    defaultQuantity: 10,
    description: 'Lifecycle emissions for rooftop solar or wind power.',
    source: 'IPCC AR6 Median',
  },
];

export interface EmissionCalculationResult {
  activityKey: string;
  activityLabel: string;
  category: EmissionCategory;
  quantity: number;
  unit: string;
  factorUsed: number;
  co2Kg: number;
  source: string;
  equivalents: {
    gasCarKm: number;
    smartphoneCharges: number;
    treeDaysToAbsorb: number;
  };
}

export function getActivityByKey(key: string): ActivityFactor | undefined {
  return ACTIVITY_FACTORS.find((a) => a.key === key);
}

export function getActivitiesByCategory(category: EmissionCategory): ActivityFactor[] {
  return ACTIVITY_FACTORS.filter((a) => a.category === category);
}

export function calculateEmission(activityKey: string, quantity: number): EmissionCalculationResult {
  const factor = getActivityByKey(activityKey);
  if (!factor) {
    throw new Error(`Unknown activity key: ${activityKey}`);
  }
  const safeQty = Math.max(0, Math.min(BLUEPRINT_LIMITS.QUANTITY_MAX, Number(quantity) || 0));
  const co2Kg = round2(safeQty * factor.factorKgPerUnit);
  return {
    activityKey: factor.key,
    activityLabel: factor.label,
    category: factor.category,
    quantity: round2(safeQty),
    unit: factor.unit,
    factorUsed: factor.factorKgPerUnit,
    co2Kg,
    source: factor.source,
    equivalents: {
      gasCarKm: round1(co2Kg / 0.171),
      smartphoneCharges: Math.round(co2Kg / 0.00822),
      // Average mature tree absorbs ~21 kg CO2/year (~0.0575 kg/day)
      treeDaysToAbsorb: round1(co2Kg / 0.0575),
    },
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function formatDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRelativeDateISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatDateISO(d);
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export const QUICK_PRESETS = [
  { activityKey: 'car_petrol', quantity: 16, label: 'Car commute (16 km)' },
  { activityKey: 'rail_metro', quantity: 18, label: 'Metro trip (18 km)' },
  { activityKey: 'bike_walk', quantity: 5, label: 'Bike ride (5 km)' },
  { activityKey: 'meal_vegan', quantity: 1, label: 'Vegan lunch' },
  { activityKey: 'meal_poultry', quantity: 1, label: 'Chicken dinner' },
  { activityKey: 'grid_electricity', quantity: 11, label: 'Home power (11 kWh)' },
  { activityKey: 'renewable_electricity', quantity: 8, label: 'Solar usage (8 kWh)' },
] as const;

export function buildSampleWeekEntries() {
  // Strictly <= 9 docs, created only on explicit user button click
  return [
    { activityKey: 'car_petrol', quantity: 22, daysAgo: 6, notes: 'Round-trip office commute' },
    { activityKey: 'meal_beef', quantity: 1, daysAgo: 6, notes: 'Dinner out' },
    { activityKey: 'grid_electricity', quantity: 14, daysAgo: 5, notes: 'Daily home power & AC' },
    { activityKey: 'rail_metro', quantity: 18, daysAgo: 4, notes: 'Took metro instead of driving' },
    { activityKey: 'meal_vegetarian', quantity: 2, daysAgo: 3, notes: 'Plant-based lunch and dinner' },
    { activityKey: 'natural_gas', quantity: 15, daysAgo: 2, notes: 'Evening heating & cooking' },
    { activityKey: 'bike_walk', quantity: 6, daysAgo: 1, notes: 'Biked to local market' },
    { activityKey: 'meal_vegan', quantity: 1, daysAgo: 1, notes: 'Lentil bowl lunch' },
    { activityKey: 'renewable_electricity', quantity: 10, daysAgo: 0, notes: 'Rooftop solar daytime load' },
  ];
}
