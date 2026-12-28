import { CardColor, CardValue } from './types';

export interface MicroTip {
  title: string;
  text: string;
}

export const SPECIAL_CARD_TIPS: Partial<Record<CardValue, MicroTip>> = {
  skip: {
    title: 'DROP (Firewall)',
    text: 'En un firewall, DROP descarta el paquete en silencio sin avisar al remitente, cortando el turno/conexión.',
  },
  reverse: {
    title: 'REVERSE PROXY',
    text: 'Un proxy inverso recibe peticiones externas y las redirige internamente, ocultando e invirtiendo la exposición del servidor real.',
  },
  draw2: {
    title: 'SYN FLOOD +2',
    text: 'Un ataque SYN Flood envía miles de paquetes SYN sin cerrar el handshake TCP, saturando la cola del servidor.',
  },
  wild: {
    title: 'NAT SWITCH',
    text: 'NAT traduce direcciones IP privadas a públicas y viceversa, cambiando la ruta o contexto de red del paquete.',
  },
  wild4: {
    title: 'DDOS +4',
    text: 'Un ataque DDoS inunda un servicio desde múltiples orígenes a la vez hasta agotar ancho de banda o CPU.',
  },
};

export interface EncyclopediaEntry {
  id: string;
  title: string;
  category: 'protocol' | 'card';
  previewColor: CardColor | 'wild';
  previewValue: CardValue;
  portOrTag: string;
  summary: string;
  realWorld: string;
  mitigation: string;
}

export const ENCYCLOPEDIA_ENTRIES: EncyclopediaEntry[] = [
  {
    id: 'http',
    title: 'Rojo · Firewall (HTTP)',
    category: 'protocol',
    previewColor: 'red',
    previewValue: '8',
    portOrTag: 'Puertos 80 / 443',
    summary: 'Representa el tráfico web y las reglas de filtrado perimetral que deciden qué paquetes pasan o se bloquean.',
    realWorld: 'HTTP (80) viaja en texto plano y es vulnerable a intercepción; HTTPS (443) cifra el contenido con TLS.',
    mitigation: 'Usar siempre HTTPS/TLS, cabeceras de seguridad (HSTS, CSP) y un WAF delante de aplicaciones web.',
  },
  {
    id: 'tcp',
    title: 'Azul · TCP (Blue Team)',
    category: 'protocol',
    previewColor: 'blue',
    previewValue: '4',
    portOrTag: 'Capa de transporte',
    summary: 'Protocolo fiable orientado a conexión que utiliza el saludo de tres vías (SYN → SYN-ACK → ACK).',
    realWorld: 'Asegura que los paquetes lleguen ordenados y sin pérdidas; es la base de HTTP, SSH y correo electrónico.',
    mitigation: 'Activar SYN cookies, limitar conexiones simultáneas por IP y monitorizar estados half-open.',
  },
  {
    id: 'ssh',
    title: 'Verde · SSH (Cifrado)',
    category: 'protocol',
    previewColor: 'green',
    previewValue: '2',
    portOrTag: 'Puerto 22',
    summary: 'Canal remoto cifrado empleado por administradores para gestionar servidores de forma segura.',
    realWorld: 'Reemplaza a Telnet (que enviaba contraseñas en claro). Suele ser blanco frecuente de ataques de fuerza bruta.',
    mitigation: 'Deshabilitar login por contraseña y root; usar llaves Ed25519, Fail2ban y doble factor (2FA).',
  },
  {
    id: 'dns',
    title: 'Amarillo · DNS (Routing)',
    category: 'protocol',
    previewColor: 'yellow',
    previewValue: '5',
    portOrTag: 'Puerto 53 (UDP/TCP)',
    summary: 'La agenda telefónica de Internet: traduce nombres de dominio legibles en direcciones IP.',
    realWorld: 'Vulnerable a spoofing, envenenamiento de caché y amplificación en ataques DDoS.',
    mitigation: 'Implementar DNSSEC, DNS sobre HTTPS/TLS (DoH/DoT) y restringir consultas recursivas abiertas.',
  },
  {
    id: 'drop',
    title: 'DROP (Salta turno)',
    category: 'card',
    previewColor: 'red',
    previewValue: 'skip',
    portOrTag: '20 pts · Acción Firewall',
    summary: 'Bloquea y descarta el tráfico del siguiente jugador sin enviar respuesta, haciéndole perder el turno.',
    realWorld: 'A diferencia de REJECT (que devuelve un error), DROP consume tiempo del atacante y no revela puertos activos.',
    mitigation: 'Aplicar principio de menor privilegio: política por defecto DROP y abrir solo puertos necesarios.',
  },
  {
    id: 'reverse',
    title: 'REVERSE PROXY',
    category: 'card',
    previewColor: 'blue',
    previewValue: 'reverse',
    portOrTag: '20 pts · Arquitectura',
    summary: 'Invierte el sentido de giro en la mesa (en 2 jugadores actúa como DROP y te permite repetir turno).',
    realWorld: 'Intermediario (ej. Nginx, Cloudflare) que termina TLS, balancea carga y protege servidores internos.',
    mitigation: 'Ocultar la IP real del origen, filtrar tráfico malicioso y gestionar certificados centralizados.',
  },
  {
    id: 'draw2',
    title: 'SYN FLOOD +2',
    category: 'card',
    previewColor: 'green',
    previewValue: 'draw2',
    portOrTag: '20 pts · Ataque TCP',
    summary: 'Obliga al rival a robar 2 cartas y perder turno (o a encadenar otro +2 si Stacking está activo).',
    realWorld: 'Inunda el servidor con solicitudes SYN falsas para llenar la cola de memoria de conexiones pendientes.',
    mitigation: 'Habilitar SYN cookies en el kernel, rate limiting y depuración automática de conexiones incompletas.',
  },
  {
    id: 'nat',
    title: 'NAT SWITCH',
    category: 'card',
    previewColor: 'wild',
    previewValue: 'wild',
    portOrTag: '50 pts · Comodín Red',
    summary: 'Cambia libremente el color/protocolo activo de la partida al que mejor te convenga.',
    realWorld: 'Network Address Translation reescribe direcciones IP y puertos al cruzar entre redes privadas y públicas.',
    mitigation: 'Registrar logs de traducción con marca temporal exacta para poder rastrear incidentes internos.',
  },
  {
    id: 'ddos4',
    title: 'DDOS +4',
    category: 'card',
    previewColor: 'wild',
    previewValue: 'wild4',
    portOrTag: '50 pts · Comodín Ataque',
    summary: 'Cambia el color activo y fuerza a robar 4 cartas. El rival puede auditar si tenías cartas del color previo.',
    realWorld: 'Denegación de servicio distribuida mediante botnets para saturar recursos, red o capa de aplicación.',
    mitigation: 'Mitigación Anycast/CDN, rate limiting, scrubbing centers y reglas WAF adaptativas.',
  },
];

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export const QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'q-ssh-port',
    question: '¿Qué puerto estándar utiliza SSH para administración remota cifrada?',
    options: ['Puerto 22', 'Puerto 23', 'Puerto 80'],
    correctIndex: 0,
    explanation: 'SSH usa el puerto 22 cifrado; el 23 es Telnet (sin cifrar) y el 80 es HTTP.',
  },
  {
    id: 'q-dns-port',
    question: '¿Qué puerto usa principalmente el servicio DNS para resolver dominios?',
    options: ['Puerto 443', 'Puerto 53', 'Puerto 21'],
    correctIndex: 1,
    explanation: 'DNS opera en el puerto 53 (UDP para consultas habituales y TCP para respuestas grandes o transferencias).',
  },
  {
    id: 'q-https-port',
    question: '¿Qué puerto estándar corresponde a tráfico web cifrado con TLS (HTTPS)?',
    options: ['Puerto 80', 'Puerto 8080', 'Puerto 443'],
    correctIndex: 2,
    explanation: 'HTTPS cifra HTTP sobre TLS en el puerto 443.',
  },
  {
    id: 'q-syn-flood',
    question: '¿Qué defensa del sistema operativo mitiga eficazmente un ataque SYN Flood?',
    options: ['Activar SYN cookies', 'Abrir el puerto 23', 'Desactivar el cifrado TLS'],
    correctIndex: 0,
    explanation: 'Las SYN cookies evitan almacenar estado en memoria hasta que el cliente completa el handshake ACK.',
  },
  {
    id: 'q-drop-reject',
    question: '¿En qué se diferencia una regla de firewall DROP de REJECT?',
    options: [
      'DROP cifra el paquete; REJECT lo duplica',
      'DROP descarta en silencio; REJECT responde con error',
      'No hay ninguna diferencia técnica',
    ],
    correctIndex: 1,
    explanation: 'DROP ignora el paquete sin responder, dificultando el escaneo de puertos del atacante.',
  },
  {
    id: 'q-handshake',
    question: '¿Cuál es el orden correcto del saludo de tres vías (3-way handshake) en TCP?',
    options: ['ACK → SYN → FIN', 'SYN → SYN-ACK → ACK', 'GET → POST → OK'],
    correctIndex: 1,
    explanation: 'El cliente inicia con SYN, el servidor contesta SYN-ACK y el cliente confirma con ACK.',
  },
  {
    id: 'q-ddos',
    question: '¿Qué diferencia un ataque DDoS de un ataque DoS tradicional?',
    options: [
      'DDoS proviene de múltiples dispositivos distribuidos',
      'DDoS solo afecta a cables Ethernet',
      'DDoS se usa exclusivamente para robar contraseñas',
    ],
    correctIndex: 0,
    explanation: 'En un DDoS participan numerosos orígenes (a menudo una botnet) saturando el objetivo a la vez.',
  },
  {
    id: 'q-reverse-proxy',
    question: '¿Cuál es una ventaja clave de colocar un Reverse Proxy delante de un servidor web?',
    options: [
      'Expone la contraseña del administrador',
      'Oculta la IP interna real y balancea carga',
      'Sustituye la necesidad de actualizaciones',
    ],
    correctIndex: 1,
    explanation: 'Un proxy inverso actúa de escudo frente a Internet, filtra peticiones y gestiona TLS.',
  },
  {
    id: 'q-nat',
    question: '¿Qué función cumple NAT en un router doméstico o corporativo?',
    options: [
      'Traduce direcciones IP privadas a una IP pública',
      'Elimina automáticamente todo el malware',
      'Asigna certificados digitales HTTPS',
    ],
    correctIndex: 0,
    explanation: 'NAT permite que muchos dispositivos de una red privada compartan direcciones públicas.',
  },
  {
    id: 'q-dnssec',
    question: '¿Para qué sirve la extensión DNSSEC?',
    options: [
      'Para acelerar la descarga de vídeos',
      'Para firmar criptográficamente respuestas DNS',
      'Para bloquear anuncios en el navegador',
    ],
    correctIndex: 1,
    explanation: 'DNSSEC ayuda a prevenir la falsificación o envenenamiento de caché DNS.',
  },
  {
    id: 'q-waf',
    question: '¿Qué tipo de tráfico inspecciona principalmente un WAF?',
    options: [
      'Peticiones HTTP/HTTPS hacia aplicaciones web',
      'Señales Bluetooth cercanas',
      'Temperatura de la CPU del servidor',
    ],
    correctIndex: 0,
    explanation: 'Un Web Application Firewall filtra ataques de capa 7 como SQLi o XSS.',
  },
  {
    id: 'q-ssh-best',
    question: '¿Cuál es la práctica más segura para autenticarse en un servidor SSH?',
    options: [
      'Usar contraseña corta compartida',
      'Permitir login root sin contraseña',
      'Usar llaves criptográficas (ej. Ed25519)',
    ],
    correctIndex: 2,
    explanation: 'Las llaves públicas/privadas resisten ataques de fuerza bruta mucho mejor que las contraseñas.',
  },
  {
    id: 'q-mitm',
    question: '¿Qué significa un ataque Man-in-the-Middle (MITM)?',
    options: [
      'Un fallo físico del disco duro',
      'Interceptar y posiblemente alterar una comunicación sin que lo noten',
      'Apagar un router por falta de energía',
    ],
    correctIndex: 1,
    explanation: 'TLS/HTTPS y la validación de certificados previenen ataques MITM en la web.',
  },
  {
    id: 'q-rate-limit',
    question: '¿Qué consigue aplicar rate limiting en una API o servidor?',
    options: [
      'Limitar cuántas peticiones puede hacer un cliente por segundo',
      'Duplicar el espacio del disco',
      'Desactivar los registros de auditoría',
    ],
    correctIndex: 0,
    explanation: 'El rate limiting frena abuso automatizado, scraping agresivo y fuerza bruta.',
  },
  {
    id: 'q-least-priv',
    question: '¿En qué consiste el principio de menor privilegio?',
    options: [
      'Dar permisos de administrador a todo el equipo',
      'Conceder solo los accesos mínimos necesarios para cada rol',
      'No pedir autenticación en redes internas',
    ],
    correctIndex: 1,
    explanation: 'Limitar permisos reduce drásticamente el daño si una cuenta resulta comprometida.',
  },
  {
    id: 'q-telnet',
    question: '¿Por qué se desaconseja usar Telnet en producción?',
    options: [
      'Porque transmite datos y contraseñas en texto plano',
      'Porque solo funciona de noche',
      'Porque requiere tarjetas gráficas potentes',
    ],
    correctIndex: 0,
    explanation: 'Cualquiera en la misma red puede capturar credenciales de Telnet; siempre debe usarse SSH.',
  },
];

/** Picks a quiz question avoiding recently seen IDs when possible. */
export function pickQuizQuestion(
  excludeIds: readonly string[] = [],
  rng: () => number = Math.random
): QuizQuestion {
  const fresh = QUIZ_BANK.filter((q) => !excludeIds.includes(q.id));
  const pool = fresh.length > 0 ? fresh : QUIZ_BANK;
  return pool[Math.floor(rng() * pool.length)];
}

/**
 * Computes the reduced draw count when a player successfully answers a defense quiz:
 * - +2 becomes 0 (completely blocked!)
 * - +4 becomes 2 (half mitigated)
 * - +6 / +8 / etc. becomes ceil(n / 2)
 */
export function calculateMitigatedDraw(pendingDraw: number): number {
  if (pendingDraw <= 2) return 0;
  return Math.ceil(pendingDraw / 2);
}

/** Colorblind geometric marker per official UNO color. */
export const COLORBLIND_SYMBOLS: Record<CardColor, string> = {
  red: '▲',
  blue: '■',
  green: '◆',
  yellow: '●',
};
