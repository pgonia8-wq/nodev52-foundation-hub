/// Configuración pública (claves publicables). Se puede reemplazar con --dart-define.
const supabaseUrl = String.fromEnvironment('SUPABASE_URL', defaultValue: 'https://rjjylqyawiffmukjesso.supabase.co');
const supabaseKey = String.fromEnvironment('SUPABASE_PUBLISHABLE_KEY', defaultValue: 'sb_publishable_gzbgTDlrE9K4SNYv5UlIww_VUrWeFVb');
/// Dirección de la web NODEV52 que atiende aula, voz y evaluaciones.
const appUrl = String.fromEnvironment('APP_URL', defaultValue: 'https://id-preview--155332bb-12a8-49d2-8bda-74876302718b.lovable.app');
const authRedirect = 'nodev52://login-callback';
const countries = {'AR': 'Argentina', 'CL': 'Chile', 'BR': 'Brasil', 'CO': 'Colombia', 'SV': 'El Salvador', 'MX': 'México'};
String localeFor(String c) => c == 'BR' ? 'pt-BR' : 'es';
const consentVersion = 'tutor-v1';
