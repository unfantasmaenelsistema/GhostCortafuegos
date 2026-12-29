import { shuffle } from './engine';
import type { Rng } from './engine';
import type { AttackId, GameState } from './types';

export interface Question {
  id: string;
  topic: AttackId;
  text: string;
  /** La primera es la correcta; se barajan al enseñarlas */
  options: [string, string, string];
  why: string;
}

export const QUESTIONS: Question[] = [
  { id: 'd1', topic: 'ddos', text: '¿En qué se diferencia un DDoS de un DoS?', options: ['El ataque llega desde muchos equipos a la vez', 'El ataque roba datos además de saturar', 'El ataque solo funciona dentro de la red local'], why: 'La primera D es de «distribuido». Al venir de miles de equipos, bloquear una dirección no sirve.' },
  { id: 'd2', topic: 'ddos', text: 'Una avalancha de SYN llena la tabla de conexiones del servidor. ¿Qué ayuda?', options: ['Activar las SYN cookies', 'Cambiar el puerto del servicio', 'Renovar el certificado TLS'], why: 'Con SYN cookies, el servidor no guarda nada hasta que el cliente completa el saludo.' },
  { id: 'd3', topic: 'ddos', text: '¿Cuál es el orden del saludo de tres pasos de TCP?', options: ['SYN, SYN-ACK, ACK', 'SYN, ACK, SYN-ACK', 'ACK, SYN, SYN-ACK'], why: 'El cliente pide, el servidor acepta y el cliente confirma. La inundación SYN deja el último paso sin hacer.' },
  { id: 'd4', topic: 'ddos', text: 'Un cortafuegos puede responder con DROP o con REJECT. ¿Qué hace DROP?', options: ['Descarta el paquete sin avisar', 'Descarta el paquete y devuelve un error', 'Guarda el paquete para analizarlo'], why: 'REJECT avisa al que llama; DROP lo deja esperando y no gasta respuesta.' },

  { id: 'p1', topic: 'phishing', text: 'Un correo del banco pide que entres con un enlace. ¿Qué es lo más seguro?', options: ['Escribir tú la dirección del banco', 'Comprobar que el enlace empieza por https', 'Responder al correo para preguntar'], why: 'Las páginas falsas también tienen HTTPS. Lo fiable es llegar por tu cuenta.' },
  { id: 'p2', topic: 'phishing', text: '¿Qué garantiza el candado de una página web?', options: ['Que la conexión va cifrada', 'Que la empresa es de confianza', 'Que la página no tiene virus'], why: 'El certificado protege el viaje y confirma el dominio, no las intenciones de su dueño.' },
  { id: 'p3', topic: 'phishing', text: '¿Qué segundo factor aguanta mejor una página de acceso falsa?', options: ['Una llave de seguridad', 'Un código por SMS', 'Un código de una aplicación'], why: 'La llave comprueba el dominio y no responde en una web falsa. Los códigos se pueden teclear en ella.' },
  { id: 'p4', topic: 'phishing', text: '¿Para qué sirve DMARC?', options: ['Para dificultar que suplanten tu dominio en el correo', 'Para cifrar el correo de extremo a extremo', 'Para borrar el correo no deseado del buzón'], why: 'Se apoya en SPF y DKIM y dice qué hacer con los mensajes que no los superan.' },

  { id: 'b1', topic: 'bruta', text: '¿Cuál es la forma más segura de entrar por SSH?', options: ['Con un par de claves y sin contraseña', 'Con una contraseña que cambia cada mes', 'Con el usuario root y una contraseña larga'], why: 'Una clave no se adivina probando. Lo normal es desactivar las contraseñas y el acceso de root.' },
  { id: 'b2', topic: 'bruta', text: '¿Qué puerto usa RDP, el escritorio remoto de Windows?', options: ['3389', '3306', '5900'], why: 'El 3306 es MySQL y el 5900 es VNC. Ninguno de los tres debería estar abierto a Internet.' },
  { id: 'b3', topic: 'bruta', text: 'Mueves SSH del puerto 22 al 2222. ¿Qué consigues?', options: ['Menos intentos automáticos, pero no más protección', 'Que nadie de fuera pueda encontrarlo', 'Que las contraseñas viajen mejor cifradas'], why: 'Reduce el ruido de los registros. Un escaneo completo lo encuentra igual.' },
  { id: 'b4', topic: 'bruta', text: 'Prueban las contraseñas filtradas de otra web en la tuya. ¿Qué lo evita mejor?', options: ['No repetir contraseñas y usar doble factor', 'Cambiar el nombre de usuario cada año', 'Exigir un símbolo en cada contraseña'], why: 'Se llama relleno de credenciales. No adivina nada: usa contraseñas que ya son buenas en otro sitio.' },

  { id: 'r1', topic: 'ransomware', text: 'En la regla 3-2-1, ¿qué significa el 1?', options: ['Una copia en otro lugar', 'Una copia al día como mínimo', 'Una persona encargada de las copias'], why: 'Tres copias, en dos soportes y una fuera, para que un mismo desastre no se las lleve todas.' },
  { id: 'r2', topic: 'ransomware', text: 'Un equipo empieza a cifrar archivos. ¿Qué haces primero?', options: ['Desconectarlo de la red', 'Pagar antes de que suba el rescate', 'Formatearlo cuanto antes'], why: 'Así no alcanza las carpetas compartidas. Formatear borra las pruebas y pagar no garantiza nada.' },
  { id: 'r3', topic: 'ransomware', text: '¿Qué puerto usan las carpetas compartidas de Windows (SMB)?', options: ['445', '443', '465'], why: 'El 443 es HTTPS y el 465, SMTPS. WannaCry se extendió por el 445.' },
  { id: 'r4', topic: 'ransomware', text: 'Cada persona accede solo a las carpetas que necesita. ¿Cómo se llama?', options: ['Mínimo privilegio', 'Doble factor', 'Alta disponibilidad'], why: 'El ransomware solo cifra lo que puede escribir la cuenta infectada: con menos permisos, menos daño.' },
];

/** Pregunta pendiente sobre un ataque. Depende de la partida: recargar la página no la cambia */
export function pickQuestion(s: GameState, topic: AttackId, rng: Rng = Math.random): (Question & { shown: string[] }) | null {
  const left = QUESTIONS.filter((q) => q.topic === topic && !s.asked.includes(q.id));
  if (!left.length) return null;
  const q = left[s.nextLog % left.length];
  return { ...q, shown: shuffle(q.options, rng) };
}
