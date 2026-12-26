export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 72;

export interface PasswordRule {
  label: string;
  met: boolean;
}

export interface PasswordStrength {
  rules: PasswordRule[];
  score: number;
  total: number;
  label: string;
}

const STRENGTH_LABELS = ['Muy débil', 'Débil', 'Media', 'Buena', 'Fuerte', 'Excelente'];

export function evaluatePassword(password: string): PasswordStrength {
  const rules: PasswordRule[] = [
    {
      label: `Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres`,
      met: password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX,
    },
    { label: 'Una letra mayúscula', met: /[A-ZÁÉÍÓÚÑ]/.test(password) },
    { label: 'Una letra minúscula', met: /[a-záéíóúñ]/.test(password) },
    { label: 'Un número', met: /\d/.test(password) },
    { label: 'Un símbolo', met: /[^\p{L}\d]/u.test(password) },
  ];
  const score = rules.filter((rule) => rule.met).length;
  return { rules, score, total: rules.length, label: STRENGTH_LABELS[score] };
}
