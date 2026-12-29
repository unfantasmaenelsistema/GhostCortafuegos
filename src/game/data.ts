import type { AttackId, DefenseId, Family, Level, Mark } from './types';

export const FAMILIES: Record<Family, { name: string; color: string }> = {
  web: { name: 'Web y nombres', color: '#22d3ee' },
  correo: { name: 'Correo', color: '#f9a8d4' },
  remoto: { name: 'Acceso remoto', color: '#fdba74' },
  datos: { name: 'Datos y archivos', color: '#c4b5fd' },
};

export const MARKS: Record<Mark, { name: string; risk: number; text: string }> = {
  cifrado: { name: 'Cifrado', risk: 1, text: 'Protege los datos mientras viajan.' },
  interno: { name: 'Interno', risk: 2, text: 'No se publica en Internet: se usa dentro o a través de una VPN.' },
  claro: { name: 'En claro', risk: 3, text: 'Quien esté en el camino puede leerlo. Tiene un sustituto cifrado.' },
};

export interface Service {
  name: string;
  port: string;
  family: Family;
  mark: Mark;
  /** Servicio cifrado que lo sustituye */
  by?: string;
  text: string;
}

export const SERVICES: Record<string, Service> = {
  https: { name: 'HTTPS', port: '443', family: 'web', mark: 'cifrado', text: 'La web con TLS. Protege el viaje, pero no garantiza que la página sea honrada.' },
  dot: { name: 'DNS sobre TLS', port: '853', family: 'web', mark: 'cifrado', text: 'Las consultas de nombres van cifradas y nadie ve qué dominios pides por el camino.' },
  http: { name: 'HTTP', port: '80', family: 'web', mark: 'claro', by: 'https', text: 'La web sin cifrar. Hoy solo se deja para redirigir a HTTPS.' },
  dns: { name: 'DNS', port: '53', family: 'web', mark: 'claro', by: 'dot', text: 'Traduce nombres a direcciones IP. La consulta clásica viaja a la vista.' },
  squid: { name: 'Proxy Squid', port: '3128', family: 'web', mark: 'interno', text: 'Intermediario de navegación. Abierto a Internet, lo usaría cualquiera para esconderse.' },
  dhcp: { name: 'DHCP', port: '67', family: 'web', mark: 'interno', text: 'Reparte direcciones IP a los equipos. Solo tiene sentido dentro de la red.' },

  imaps: { name: 'IMAPS', port: '993', family: 'correo', mark: 'cifrado', text: 'Lee el correo en el servidor con TLS desde el primer momento.' },
  pop3s: { name: 'POP3S', port: '995', family: 'correo', mark: 'cifrado', text: 'Descarga el correo al equipo con la conexión cifrada.' },
  smtps: { name: 'SMTPS', port: '465', family: 'correo', mark: 'cifrado', text: 'Envía el correo desde tu programa con TLS desde el primer momento.' },
  imap: { name: 'IMAP', port: '143', family: 'correo', mark: 'claro', by: 'imaps', text: 'Lee el correo en el servidor. Sin TLS, la contraseña va a la vista.' },
  pop3: { name: 'POP3', port: '110', family: 'correo', mark: 'claro', by: 'pop3s', text: 'Descarga el correo al equipo. Sin TLS, la contraseña va a la vista.' },
  smtp: { name: 'SMTP', port: '25', family: 'correo', mark: 'claro', by: 'smtps', text: 'Correo entre servidores. Para enviar desde tu programa se usa un puerto cifrado.' },

  ssh: { name: 'SSH', port: '22', family: 'remoto', mark: 'cifrado', text: 'Consola remota cifrada. Mejor con claves que con contraseña.' },
  openvpn: { name: 'OpenVPN', port: '1194', family: 'remoto', mark: 'cifrado', text: 'Túnel cifrado para entrar en la red de la empresa desde fuera.' },
  telnet: { name: 'Telnet', port: '23', family: 'remoto', mark: 'claro', by: 'ssh', text: 'Consola remota de otra época: todo lo que tecleas viaja a la vista.' },
  vnc: { name: 'VNC', port: '5900', family: 'remoto', mark: 'claro', by: 'ssh', text: 'Escritorio remoto. El clásico no cifra la pantalla: se mete en un túnel SSH.' },
  rdp: { name: 'RDP', port: '3389', family: 'remoto', mark: 'interno', text: 'Escritorio remoto de Windows. Publicado en Internet recibe ataques a diario.' },
  winrm: { name: 'WinRM', port: '5985', family: 'remoto', mark: 'interno', text: 'Administra equipos Windows a distancia. Es cosa de la red de administración.' },

  ftps: { name: 'FTPS', port: '990', family: 'datos', mark: 'cifrado', text: 'Transferencia de archivos con TLS. No es SFTP, que va dentro de SSH.' },
  ldaps: { name: 'LDAPS', port: '636', family: 'datos', mark: 'cifrado', text: 'Consulta el directorio de usuarios con TLS.' },
  ftp: { name: 'FTP', port: '21', family: 'datos', mark: 'claro', by: 'ftps', text: 'Transfiere archivos y contraseñas sin cifrar.' },
  ldap: { name: 'LDAP', port: '389', family: 'datos', mark: 'claro', by: 'ldaps', text: 'Directorio de usuarios. Sin TLS, las credenciales pueden leerse.' },
  smb: { name: 'SMB', port: '445', family: 'datos', mark: 'interno', text: 'Carpetas compartidas de Windows. WannaCry se propagó por este puerto.' },
  mysql: { name: 'MySQL', port: '3306', family: 'datos', mark: 'interno', text: 'Base de datos. Solo debe hablar con la aplicación que la usa.' },
};

export const ATTACKS: Record<AttackId, { name: string; family: Family; stop: DefenseId; effect: string; text: string }> = {
  ddos: { name: 'DDoS', family: 'web', stop: 'filtro', effect: 'Pierde el próximo turno', text: 'Miles de equipos piden a la vez hasta que el servicio deja de responder.' },
  phishing: { name: 'Phishing', family: 'correo', stop: 'mfa', effect: 'Roba 2 cartas', text: 'Un correo falso consigue que alguien entregue su contraseña.' },
  bruta: { name: 'Fuerza bruta', family: 'remoto', stop: 'bloqueo', effect: 'Roba 1, y 1 más por cada servicio en claro (máximo 4)', text: 'Prueba contraseñas sin parar hasta que una funciona.' },
  ransomware: { name: 'Ransomware', family: 'datos', stop: 'copias', effect: 'Roba 3 cartas', text: 'Cifra los archivos y pide un rescate.' },
};

export const DEFENSES: Record<DefenseId, { name: string; stops: AttackId; text: string }> = {
  filtro: { name: 'Filtrado anti-DDoS', stops: 'ddos', text: 'El proveedor separa el tráfico falso antes de que llegue a tu línea.' },
  mfa: { name: 'Doble factor', stops: 'phishing', text: 'Con la contraseña robada no basta para entrar.' },
  bloqueo: { name: 'Límite de intentos', stops: 'bruta', text: 'Tras varios fallos seguidos, la dirección o la cuenta queda bloqueada un tiempo.' },
  copias: { name: 'Copias 3-2-1', stops: 'ransomware', text: 'Con una copia fuera de su alcance se recuperan los datos sin pagar.' },
};

export const FAMILY_IDS = Object.keys(FAMILIES) as Family[];
export const LEVELS: Record<Level, string> = { junior: 'Júnior', senior: 'Sénior', experta: 'Experta' };
export const TARGETS = [
  { value: 1, label: '1 ronda' },
  { value: 30, label: 'Media' },
  { value: 60, label: 'Larga' },
];
/** Riesgo que suma cada carta que se queda en la mano */
export const ATTACK_RISK = 4;
export const DEFENSE_RISK = 2;
export const COPIES = { service: 2, attack: 3, defense: 5 };
