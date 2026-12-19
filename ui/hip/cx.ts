/** 极简 className 拼接（不引入 clsx / tailwind-merge） */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}