import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";
import { Timestamp } from "firebase/firestore";
import { ptBR } from "date-fns/locale";

/**
 * Merge Tailwind CSS classes with clsx
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Convert Firestore Timestamp to Date
 */
export function toDate(
  value: Timestamp | Date | string | number | { seconds: number } | null | undefined
): Date {
  // Se já é uma Date válida, retorna
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }

  // Se é string, tenta converter
  if (typeof value === 'string') {
    const date = new Date(value);
    // Se a conversão resultou em data inválida, retorna data atual
    if (isNaN(date.getTime())) {
      console.warn('Invalid date string:', value);
      return new Date();
    }
    return date;
  }

  // Se é Timestamp do Firestore
  if (value && typeof value.toDate === 'function') {
    try {
      return value.toDate();
    } catch (error) {
      console.warn('Error converting Timestamp:', error);
      return new Date();
    }
  }

  // Se é um objeto com seconds (formato Timestamp serializado)
  if (value && typeof value === "object" && "seconds" in value && typeof value.seconds === "number") {
    return new Date(value.seconds * 1000);
  }

  // Fallback: tenta criar Date
  try {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      console.warn('Invalid date value:', value);
      return new Date();
    }
    return date;
  } catch (error) {
    console.warn('Error creating Date:', error);
    return new Date();
  }
}

/**
 * Format CPF: 12345678901 -> 123.456.789-01
 */
export function formatCPF(cpf: string): string {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

/**
 * Format Phone: 11987654321 -> (11) 98765-4321
 */
export function formatPhone(phone: string): string {
  if (phone.length === 11) {
    return phone.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  }
  return phone.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
}

/**
 * Format CEP: 12345678 -> 12345-678
 */
export function formatCEP(cep: string): string {
  return cep.replace(/(\d{5})(\d{3})/, "$1-$2");
}

/**
 * Format Date to Brazilian format
 */
export function formatDate(date: Date | string | Timestamp, formatStr: string = "dd/MM/yyyy"): string {
  const dateObj = toDate(date);
  return format(dateObj, formatStr, { locale: ptBR });
}

/**
 * Format relative time (e.g., "há 2 horas")
 */
export function formatRelativeTime(date: Date | string | Timestamp): string {
  const dateObj = toDate(date);
  return formatDistanceToNow(dateObj, { addSuffix: true, locale: ptBR });
}

/**
 * Calculate age from birth date
 */
export function calculateAge(birthDate: Date | string | Timestamp | number | null | undefined): number {
  // Converter para Date usando a função toDate
  const date = toDate(birthDate);

  // Verificar se a data é válida
  if (isNaN(date.getTime())) {
    return 0;
  }

  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const monthDiff = today.getMonth() - date.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < date.getDate())) {
    age--;
  }

  return age;
}

/**
 * Validate CPF
 */
export function isValidCPF(cpf: string): boolean {
  cpf = cpf.replace(/\D/g, "");

  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) {
    return false;
  }

  let sum = 0;
  let remainder;

  for (let i = 1; i <= 9; i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (11 - i);
  }

  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cpf.substring(9, 10))) return false;

  sum = 0;
  for (let i = 1; i <= 10; i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (12 - i);
  }

  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cpf.substring(10, 11))) return false;

  return true;
}

/**
 * Generate QR Code data
 */
export function generateQRCodeData(type: string, id: string): string {
  return JSON.stringify({ type, id, timestamp: Date.now() });
}

/**
 * Parse QR Code data
 */
export function parseQRCodeData(data: string): { type: string; id: string; timestamp: number } | null {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

/**
 * Calculate days until date
 */
export function daysUntil(date: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);

  const diffTime = targetDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Check if date is within therapeutic window
 */
export function isWithinTherapeuticWindow(
  scheduledDate: Date,
  actualDate: Date,
  windowMinutes: number = 30
): boolean {
  const diffMinutes = Math.abs(actualDate.getTime() - scheduledDate.getTime()) / (1000 * 60);
  return diffMinutes <= windowMinutes;
}

/**
 * Format currency (BRL)
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

/**
 * Format a value as milligrams
 */
export function formatMg(value?: number, unit = "mg"): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "-";
  return `${value.toLocaleString("pt-BR")} ${unit}`;
}

/**
 * Extract a numeric dose (mg) from a free-text field like "7,5 mg"
 */
export function parseDoseToNumber(dose?: string | number | null): number | null {
  if (dose === undefined || dose === null) {
    return null;
  }

  if (typeof dose === "number") {
    return Number.isFinite(dose) ? dose : null;
  }

  const normalized = dose
    .replace(/[^0-9.,-]/g, "")
    .replace(/,/g, ".")
    .replace(/(\..*)\./g, "$1");

  const parsed = parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return Number(parsed.toFixed(4));
}

/**
 * Slugify string
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
