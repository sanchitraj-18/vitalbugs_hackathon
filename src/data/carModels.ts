import { CarModel, FitCheckResult, ParkingZone } from '../types/parkwise';

export const INDIAN_CAR_MODELS: CarModel[] = [
  {
    id: 'maruti-alto-k10',
    brand: 'Maruti Suzuki',
    model: 'Alto K10',
    category: 'Hatchback',
    lengthMm: 3530,
    widthMm: 1490,
    heightMm: 1520,
    turningRadiusM: 4.5,
  },
  {
    id: 'maruti-wagonr',
    brand: 'Maruti Suzuki',
    model: 'WagonR',
    category: 'Hatchback',
    lengthMm: 3655,
    widthMm: 1620,
    heightMm: 1675,
    turningRadiusM: 4.7,
  },
  {
    id: 'maruti-swift',
    brand: 'Maruti Suzuki',
    model: 'Swift',
    category: 'Hatchback',
    lengthMm: 3860,
    widthMm: 1735,
    heightMm: 1520,
    turningRadiusM: 4.8,
  },
  {
    id: 'maruti-baleno',
    brand: 'Maruti Suzuki',
    model: 'Baleno',
    category: 'Hatchback',
    lengthMm: 3990,
    widthMm: 1745,
    heightMm: 1500,
    turningRadiusM: 4.85,
  },
  {
    id: 'tata-tiago',
    brand: 'Tata',
    model: 'Tiago',
    category: 'Hatchback',
    lengthMm: 3765,
    widthMm: 1677,
    heightMm: 1535,
    turningRadiusM: 4.9,
  },
  {
    id: 'hyundai-i20',
    brand: 'Hyundai',
    model: 'i20',
    category: 'Hatchback',
    lengthMm: 3995,
    widthMm: 1775,
    heightMm: 1505,
    turningRadiusM: 5.2,
  },
  {
    id: 'maruti-dzire',
    brand: 'Maruti Suzuki',
    model: 'Dzire',
    category: 'Compact Sedan',
    lengthMm: 3995,
    widthMm: 1735,
    heightMm: 1525,
    turningRadiusM: 4.8,
  },
  {
    id: 'honda-city',
    brand: 'Honda',
    model: 'City',
    category: 'Sedan',
    lengthMm: 4583,
    widthMm: 1748,
    heightMm: 1489,
    turningRadiusM: 5.3,
  },
  {
    id: 'hyundai-verna',
    brand: 'Hyundai',
    model: 'Verna',
    category: 'Sedan',
    lengthMm: 4535,
    widthMm: 1765,
    heightMm: 1475,
    turningRadiusM: 5.2,
  },
  {
    id: 'tata-punch',
    brand: 'Tata',
    model: 'Punch',
    category: 'Compact SUV',
    lengthMm: 3827,
    widthMm: 1742,
    heightMm: 1615,
    turningRadiusM: 5.0,
  },
  {
    id: 'tata-nexon',
    brand: 'Tata',
    model: 'Nexon',
    category: 'Compact SUV',
    lengthMm: 3995,
    widthMm: 1804,
    heightMm: 1620,
    turningRadiusM: 5.1,
  },
  {
    id: 'maruti-brezza',
    brand: 'Maruti Suzuki',
    model: 'Brezza',
    category: 'Compact SUV',
    lengthMm: 3995,
    widthMm: 1790,
    heightMm: 1685,
    turningRadiusM: 5.2,
  },
  {
    id: 'hyundai-creta',
    brand: 'Hyundai',
    model: 'Creta',
    category: 'Compact SUV',
    lengthMm: 4330,
    widthMm: 1790,
    heightMm: 1635,
    turningRadiusM: 5.3,
  },
  {
    id: 'kia-seltos',
    brand: 'Kia',
    model: 'Seltos',
    category: 'Compact SUV',
    lengthMm: 4365,
    widthMm: 1800,
    heightMm: 1645,
    turningRadiusM: 5.3,
  },
  {
    id: 'mahindra-thar',
    brand: 'Mahindra',
    model: 'Thar',
    category: 'SUV / MPV',
    lengthMm: 3985,
    widthMm: 1820,
    heightMm: 1844,
    turningRadiusM: 5.2,
  },
  {
    id: 'mahindra-xuv700',
    brand: 'Mahindra',
    model: 'XUV700',
    category: 'SUV / MPV',
    lengthMm: 4695,
    widthMm: 1890,
    heightMm: 1755,
    turningRadiusM: 5.6,
  },
  {
    id: 'toyota-innova-hycross',
    brand: 'Toyota',
    model: 'Innova Hycross',
    category: 'SUV / MPV',
    lengthMm: 4755,
    widthMm: 1850,
    heightMm: 1795,
    turningRadiusM: 5.7,
  },
  {
    id: 'toyota-fortuner',
    brand: 'Toyota',
    model: 'Fortuner',
    category: 'SUV / MPV',
    lengthMm: 4795,
    widthMm: 1855,
    heightMm: 1835,
    turningRadiusM: 5.8,
  },
];

// Comfortable safety buffer for 100% Fit guarantee:
// +300 mm bumper length clearance, +350 mm mirror/door opening width, +900 mm side-lane passing width
const SAFE_LENGTH_BUFFER_MM = 300;
const SAFE_WIDTH_BUFFER_MM = 350;
const SAFE_LANE_BUFFER_MM = 900;

export function checkCarFit(zone: ParkingZone, car: CarModel): FitCheckResult {
  if (!zone.vehicleTypes.includes('car')) {
    return {
      status: 'DOES NOT FIT',
      fits100Percent: false,
      lengthMarginMm: 0,
      widthMarginMm: 0,
      laneMarginMm: 0,
      summary: `Two-wheeler only lane. ${car.brand} ${car.model} is not permitted here.`,
    };
  }

  const lengthMarginMm = zone.bayLengthMm - car.lengthMm;
  const widthMarginMm = zone.bayWidthMm - car.widthMm;
  const laneMarginMm = zone.laneWidthMm - car.widthMm;

  if (lengthMarginMm < 80 || widthMarginMm < 120 || laneMarginMm < 550) {
    return {
      status: 'DOES NOT FIT',
      fits100Percent: false,
      lengthMarginMm,
      widthMarginMm,
      laneMarginMm,
      summary: `${car.brand} ${car.model} (${car.lengthMm} × ${car.widthMm} mm) exceeds safe bay/lane dimensions (${zone.bayLengthMm} × ${zone.bayWidthMm} mm bay, ${zone.laneWidthMm} mm lane).`,
    };
  }

  if (
    lengthMarginMm >= SAFE_LENGTH_BUFFER_MM &&
    widthMarginMm >= SAFE_WIDTH_BUFFER_MM &&
    laneMarginMm >= SAFE_LANE_BUFFER_MM
  ) {
    return {
      status: '100% FIT',
      fits100Percent: true,
      lengthMarginMm,
      widthMarginMm,
      laneMarginMm,
      summary: `Your ${car.brand} ${car.model} (${car.lengthMm} × ${car.widthMm} mm) will 100% fit in this side lane with +${lengthMarginMm} mm length and +${widthMarginMm} mm width clearance.`,
    };
  }

  return {
    status: 'TIGHT FIT',
    fits100Percent: false,
    lengthMarginMm,
    widthMarginMm,
    laneMarginMm,
    summary: `Tight fit for ${car.brand} ${car.model}: physically enters (${lengthMarginMm} mm length, ${widthMarginMm} mm width spare), requires careful mirror & turn alignment.`,
  };
}
