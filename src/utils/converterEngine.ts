export interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  factorToBase: number;
}

export interface UnitCategory {
  id: string;
  label: string;
  baseUnitId: string;
  units: UnitDef[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    baseUnitId: 'm',
    units: [
      { id: 'nm', label: 'Nanometer', symbol: 'nm', factorToBase: 1e-9 },
      { id: 'um', label: 'Micrometer', symbol: 'μm', factorToBase: 1e-6 },
      { id: 'mm', label: 'Millimeter', symbol: 'mm', factorToBase: 0.001 },
      { id: 'cm', label: 'Centimeter', symbol: 'cm', factorToBase: 0.01 },
      { id: 'm', label: 'Meter', symbol: 'm', factorToBase: 1 },
      { id: 'km', label: 'Kilometer', symbol: 'km', factorToBase: 1000 },
      { id: 'in', label: 'Inch', symbol: 'in', factorToBase: 0.0254 },
      { id: 'ft', label: 'Foot', symbol: 'ft', factorToBase: 0.3048 },
      { id: 'yd', label: 'Yard', symbol: 'yd', factorToBase: 0.9144 },
      { id: 'mi', label: 'Mile', symbol: 'mi', factorToBase: 1609.344 },
      { id: 'nmi', label: 'Nautical Mile', symbol: 'nmi', factorToBase: 1852 },
      { id: 'au', label: 'Astronomical Unit', symbol: 'AU', factorToBase: 1.495978707e11 },
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    baseUnitId: 'kg',
    units: [
      { id: 'ug', label: 'Microgram', symbol: 'μg', factorToBase: 1e-9 },
      { id: 'mg', label: 'Milligram', symbol: 'mg', factorToBase: 1e-6 },
      { id: 'g', label: 'Gram', symbol: 'g', factorToBase: 0.001 },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', factorToBase: 1 },
      { id: 't', label: 'Metric Tonne', symbol: 't', factorToBase: 1000 },
      { id: 'oz', label: 'Ounce', symbol: 'oz', factorToBase: 0.028349523125 },
      { id: 'lb', label: 'Pound', symbol: 'lb', factorToBase: 0.45359237 },
      { id: 'st', label: 'Stone', symbol: 'st', factorToBase: 6.35029318 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    baseUnitId: 'c',
    units: [
      { id: 'c', label: 'Celsius', symbol: '°C', factorToBase: 1 },
      { id: 'f', label: 'Fahrenheit', symbol: '°F', factorToBase: 1 },
      { id: 'k', label: 'Kelvin', symbol: 'K', factorToBase: 1 },
      { id: 'r', label: 'Rankine', symbol: '°R', factorToBase: 1 },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    baseUnitId: 'mps',
    units: [
      { id: 'mps', label: 'Meters / sec', symbol: 'm/s', factorToBase: 1 },
      { id: 'kmh', label: 'Kilometers / hr', symbol: 'km/h', factorToBase: 1 / 3.6 },
      { id: 'mph', label: 'Miles / hr', symbol: 'mph', factorToBase: 0.44704 },
      { id: 'kn', label: 'Knot', symbol: 'kn', factorToBase: 1852 / 3600 },
      { id: 'mach', label: 'Mach (ISA Sea Level)', symbol: 'M', factorToBase: 340.29 },
      { id: 'c_light', label: 'Speed of Light', symbol: 'c', factorToBase: 299792458 },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    baseUnitId: 'm2',
    units: [
      { id: 'mm2', label: 'Square Millimeter', symbol: 'mm²', factorToBase: 1e-6 },
      { id: 'cm2', label: 'Square Centimeter', symbol: 'cm²', factorToBase: 1e-4 },
      { id: 'm2', label: 'Square Meter', symbol: 'm²', factorToBase: 1 },
      { id: 'ha', label: 'Hectare', symbol: 'ha', factorToBase: 10000 },
      { id: 'km2', label: 'Square Kilometer', symbol: 'km²', factorToBase: 1e6 },
      { id: 'sqft', label: 'Square Foot', symbol: 'ft²', factorToBase: 0.09290304 },
      { id: 'acre', label: 'Acre', symbol: 'ac', factorToBase: 4046.8564224 },
      { id: 'sqmi', label: 'Square Mile', symbol: 'mi²', factorToBase: 2589988.110336 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    baseUnitId: 'l',
    units: [
      { id: 'ml', label: 'Milliliter', symbol: 'mL', factorToBase: 0.001 },
      { id: 'l', label: 'Liter', symbol: 'L', factorToBase: 1 },
      { id: 'm3', label: 'Cubic Meter', symbol: 'm³', factorToBase: 1000 },
      { id: 'floz', label: 'US Fluid Ounce', symbol: 'fl oz', factorToBase: 0.0295735295625 },
      { id: 'cup', label: 'US Cup', symbol: 'cup', factorToBase: 0.2365882365 },
      { id: 'gal', label: 'US Gallon', symbol: 'gal', factorToBase: 3.785411784 },
    ],
  },
  {
    id: 'data',
    label: 'Data Storage',
    baseUnitId: 'b',
    units: [
      { id: 'bit', label: 'Bit', symbol: 'b', factorToBase: 0.125 },
      { id: 'b', label: 'Byte', symbol: 'B', factorToBase: 1 },
      { id: 'kb', label: 'Kilobyte (SI)', symbol: 'KB', factorToBase: 1000 },
      { id: 'kib', label: 'Kibibyte (IEC)', symbol: 'KiB', factorToBase: 1024 },
      { id: 'mb', label: 'Megabyte (SI)', symbol: 'MB', factorToBase: 1e6 },
      { id: 'mib', label: 'Mebibyte (IEC)', symbol: 'MiB', factorToBase: 1048576 },
      { id: 'gb', label: 'Gigabyte (SI)', symbol: 'GB', factorToBase: 1e9 },
      { id: 'gib', label: 'Gibibyte (IEC)', symbol: 'GiB', factorToBase: 1073741824 },
      { id: 'tb', label: 'Terabyte (SI)', symbol: 'TB', factorToBase: 1e12 },
      { id: 'tib', label: 'Tebibyte (IEC)', symbol: 'TiB', factorToBase: 1099511627776 },
    ],
  },
  {
    id: 'energy',
    label: 'Energy',
    baseUnitId: 'j',
    units: [
      { id: 'j', label: 'Joule', symbol: 'J', factorToBase: 1 },
      { id: 'kj', label: 'Kilojoule', symbol: 'kJ', factorToBase: 1000 },
      { id: 'cal', label: 'Calorie (th)', symbol: 'cal', factorToBase: 4.184 },
      { id: 'kcal', label: 'Kilocalorie', symbol: 'kcal', factorToBase: 4184 },
      { id: 'wh', label: 'Watt-hour', symbol: 'Wh', factorToBase: 3600 },
      { id: 'kwh', label: 'Kilowatt-hour', symbol: 'kWh', factorToBase: 3.6e6 },
      { id: 'ev', label: 'Electronvolt', symbol: 'eV', factorToBase: 1.602176634e-19 },
      { id: 'btu', label: 'BTU (IT)', symbol: 'BTU', factorToBase: 1055.05585 },
    ],
  },
  {
    id: 'pressure',
    label: 'Pressure',
    baseUnitId: 'pa',
    units: [
      { id: 'pa', label: 'Pascal', symbol: 'Pa', factorToBase: 1 },
      { id: 'kpa', label: 'Kilopascal', symbol: 'kPa', factorToBase: 1000 },
      { id: 'mpa', label: 'Megapascal', symbol: 'MPa', factorToBase: 1e6 },
      { id: 'bar', label: 'Bar', symbol: 'bar', factorToBase: 1e5 },
      { id: 'atm', label: 'Atmosphere', symbol: 'atm', factorToBase: 101325 },
      { id: 'psi', label: 'PSI', symbol: 'psi', factorToBase: 6894.757293168 },
      { id: 'torr', label: 'Torr / mmHg', symbol: 'Torr', factorToBase: 101325 / 760 },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    baseUnitId: 's',
    units: [
      { id: 'ns', label: 'Nanosecond', symbol: 'ns', factorToBase: 1e-9 },
      { id: 'us', label: 'Microsecond', symbol: 'μs', factorToBase: 1e-6 },
      { id: 'ms', label: 'Millisecond', symbol: 'ms', factorToBase: 0.001 },
      { id: 's', label: 'Second', symbol: 's', factorToBase: 1 },
      { id: 'min', label: 'Minute', symbol: 'min', factorToBase: 60 },
      { id: 'hr', label: 'Hour', symbol: 'hr', factorToBase: 3600 },
      { id: 'day', label: 'Day', symbol: 'd', factorToBase: 86400 },
      { id: 'yr', label: 'Julian Year', symbol: 'yr', factorToBase: 31557600 },
    ],
  },
  {
    id: 'power',
    label: 'Power',
    baseUnitId: 'w',
    units: [
      { id: 'mw', label: 'Milliwatt', symbol: 'mW', factorToBase: 0.001 },
      { id: 'w', label: 'Watt', symbol: 'W', factorToBase: 1 },
      { id: 'kw', label: 'Kilowatt', symbol: 'kW', factorToBase: 1000 },
      { id: 'megaw', label: 'Megawatt', symbol: 'MW', factorToBase: 1e6 },
      { id: 'hp', label: 'Mechanical Horsepower', symbol: 'hp', factorToBase: 745.699872 },
    ],
  },
  {
    id: 'frequency',
    label: 'Frequency',
    baseUnitId: 'hz',
    units: [
      { id: 'hz', label: 'Hertz', symbol: 'Hz', factorToBase: 1 },
      { id: 'khz', label: 'Kilohertz', symbol: 'kHz', factorToBase: 1e3 },
      { id: 'mhz', label: 'Megahertz', symbol: 'MHz', factorToBase: 1e6 },
      { id: 'ghz', label: 'Gigahertz', symbol: 'GHz', factorToBase: 1e9 },
      { id: 'rpm', label: 'Rev / min', symbol: 'RPM', factorToBase: 1 / 60 },
    ],
  },
];

function convertTemperature(value: number, fromId: string, toId: string): number {
  let celsius: number;
  switch (fromId) {
    case 'c':
      celsius = value;
      break;
    case 'f':
      celsius = (value - 32) * (5 / 9);
      break;
    case 'k':
      celsius = value - 273.15;
      break;
    case 'r':
      celsius = (value - 491.67) * (5 / 9);
      break;
    default:
      celsius = value;
  }

  switch (toId) {
    case 'c':
      return celsius;
    case 'f':
      return celsius * (9 / 5) + 32;
    case 'k':
      return celsius + 273.15;
    case 'r':
      return (celsius + 273.15) * (9 / 5);
    default:
      return celsius;
  }
}

export function convertUnit(
  value: number,
  categoryId: string,
  fromUnitId: string,
  toUnitId: string
): number | null {
  if (!Number.isFinite(value)) return null;
  if (categoryId === 'temperature') {
    return convertTemperature(value, fromUnitId, toUnitId);
  }
  const cat = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return null;
  const fromUnit = cat.units.find((u) => u.id === fromUnitId);
  const toUnit = cat.units.find((u) => u.id === toUnitId);
  if (!fromUnit || !toUnit) return null;

  const baseValue = value * fromUnit.factorToBase;
  return baseValue / toUnit.factorToBase;
}

export function formatConvertedValue(value: number): string {
  if (!Number.isFinite(value)) return 'Error';
  if (Math.abs(value) < 1e-14) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e9 || (abs > 0 && abs < 1e-6)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(Number(value.toPrecision(10)));
}
