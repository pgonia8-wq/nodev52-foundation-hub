import type { AccessLanguage } from "./access-language";

const pt = {
  "Entrar": "Entrar",
  "Crear cuenta": "Criar conta",
  "Recuperar cuenta": "Recuperar conta",
  "Revisa tu correo para confirmar la cuenta.": "Verifique seu e-mail para confirmar a conta.",
  "Te enviamos un enlace para recuperar tu cuenta.": "Enviamos um link para recuperar sua conta.",
  "No se pudo completar": "Não foi possível concluir. Verifique os dados e tente novamente.",
  "No se pudo entrar con Google": "Não foi possível entrar com o Google",
  "Si el estudiante es menor de 18 años, la cuenta la crea su padre, madre o tutor.": "Se o estudante tiver menos de 18 anos, a conta deve ser criada pelo pai, pela mãe ou pelo responsável legal.",
  "Correo": "E-mail",
  "Contraseña": "Senha",
  "Enviar enlace": "Enviar link",
  "Continuar con Google": "Continuar com o Google",
  "Ya tengo cuenta": "Já tenho uma conta",
  "Crear cuenta nueva": "Criar uma nova conta",
  "Olvidé mi contraseña": "Esqueci minha senha",
  "Inicia sesión o crea tu cuenta en NODEV52.": "Entre ou crie sua conta no NODEV52.",
  "Nueva contraseña": "Nova senha",
  "Define una nueva contraseña para tu cuenta NODEV52.": "Defina uma nova senha para sua conta NODEV52.",
  "Escribe el código de 6 dígitos de tu app de verificación.": "Digite o código de 6 dígitos do aplicativo autenticador.",
  "No se encontró tu verificación en dos pasos.": "A verificação em duas etapas não foi encontrada.",
  "Código inválido o vencido.": "Código inválido ou expirado.",
  "Contraseña actualizada": "Senha atualizada",
  "No se pudo guardar": "Não foi possível salvar. Tente novamente.",
  "Mínimo 8 caracteres": "Mínimo de 8 caracteres",
  "Código de verificación (6 dígitos)": "Código de verificação (6 dígitos)",
  "Verificar y guardar": "Verificar e salvar",
  "Guardar": "Salvar"
} as const;

export const accessCopy = (lang: AccessLanguage) => (key: keyof typeof pt) => lang === "pt-BR" ? pt[key] : key;
