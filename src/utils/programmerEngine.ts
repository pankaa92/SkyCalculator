export type BitWidth = 64 | 32 | 16 | 8;
export type NumberBase = 'HEX' | 'DEC' | 'OCT' | 'BIN';
export type BitwiseOp = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOR' | 'LSH' | 'RSH' | 'ADD' | 'SUB' | 'MUL' | 'DIV' | 'MOD';

export function maskForWidth(width: BitWidth): bigint {
  return (1n << BigInt(width)) - 1n;
}

export function clampToWidth(value: bigint, width: BitWidth, signed: boolean): bigint {
  const mask = maskForWidth(width);
  const masked = value & mask;
  if (!signed) return masked;
  const signBit = 1n << BigInt(width - 1);
  if ((masked & signBit) !== 0n) {
    return masked - (1n << BigInt(width));
  }
  return masked;
}

export function toUnsigned(value: bigint, width: BitWidth): bigint {
  return value & maskForWidth(width);
}

export function formatInBase(
  value: bigint,
  base: NumberBase,
  width: BitWidth,
  signed: boolean
): string {
  const clamped = clampToWidth(value, width, signed);
  const unsigned = toUnsigned(clamped, width);

  switch (base) {
    case 'DEC':
      return clamped.toString(10);
    case 'HEX': {
      const hex = unsigned.toString(16).toUpperCase();
      return hex.replace(/(.{4})(?=.)/g, '$1 ');
    }
    case 'OCT': {
      const oct = unsigned.toString(8);
      return oct.replace(/(.{3})(?=.)/g, '$1 ');
    }
    case 'BIN': {
      const bin = unsigned.toString(2).padStart(width, '0');
      return bin.replace(/(.{4})(?=.)/g, '$1 ');
    }
  }
}

export function parseInBase(raw: string, base: NumberBase, width: BitWidth, signed: boolean): bigint | null {
  const cleaned = raw.replace(/\s+/g, '').trim();
  if (!cleaned || cleaned === '-') return 0n;

  try {
    let parsed: bigint;
    if (base === 'DEC') {
      if (!/^-?[0-9]+$/.test(cleaned)) return null;
      parsed = BigInt(cleaned);
    } else if (base === 'HEX') {
      if (!/^[0-9a-fA-F]+$/.test(cleaned)) return null;
      parsed = BigInt(`0x${cleaned}`);
    } else if (base === 'OCT') {
      if (!/^[0-7]+$/.test(cleaned)) return null;
      parsed = BigInt(`0o${cleaned}`);
    } else {
      if (!/^[01]+$/.test(cleaned)) return null;
      parsed = BigInt(`0b${cleaned}`);
    }
    return clampToWidth(parsed, width, signed);
  } catch {
    return null;
  }
}

export function applyBitwiseOp(
  left: bigint,
  right: bigint,
  op: BitwiseOp,
  width: BitWidth,
  signed: boolean
): { value?: bigint; error?: string } {
  const uLeft = toUnsigned(left, width);
  const uRight = toUnsigned(right, width);

  let raw: bigint;
  switch (op) {
    case 'ADD':
      raw = left + right;
      break;
    case 'SUB':
      raw = left - right;
      break;
    case 'MUL':
      raw = left * right;
      break;
    case 'DIV':
      if (right === 0n) return { error: 'Cannot divide by 0' };
      raw = left / right;
      break;
    case 'MOD':
      if (right === 0n) return { error: 'Cannot mod by 0' };
      raw = left % right;
      break;
    case 'AND':
      raw = uLeft & uRight;
      break;
    case 'OR':
      raw = uLeft | uRight;
      break;
    case 'XOR':
      raw = uLeft ^ uRight;
      break;
    case 'NAND':
      raw = ~(uLeft & uRight);
      break;
    case 'NOR':
      raw = ~(uLeft | uRight);
      break;
    case 'LSH': {
      const shift = uRight >= BigInt(width) ? BigInt(width) : uRight;
      raw = uLeft << shift;
      break;
    }
    case 'RSH': {
      const shift = uRight >= BigInt(width) ? BigInt(width) : uRight;
      raw = signed ? left >> shift : uLeft >> shift;
      break;
    }
  }

  return { value: clampToWidth(raw, width, signed) };
}

export function toggleBitAt(value: bigint, bitIndex: number, width: BitWidth, signed: boolean): bigint {
  const unsigned = toUnsigned(value, width);
  const toggled = unsigned ^ (1n << BigInt(bitIndex));
  return clampToWidth(toggled, width, signed);
}
