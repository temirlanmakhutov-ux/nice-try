import type { App } from './en.ts';

export const app: App = {
  stamp: 'Buen intento',
  real: 'Es real',
  stampScam: 'Estafa',
  stampReal: 'Real',
  play: {
    of: '{n} de {all}', ask: '¿Real o estafa?', calm: 'No hay cronómetro. La prisa es su truco, no el nuestro.', answer: 'Contestar', ringing: 'te está llamando', onCall: 'Puedes decidir en cualquier momento.',
    caught: 'Pillado.', fooled: 'Has picado.', fooledNote: 'Mejor aquí que con tu propio dinero.', right: 'Sí, es real.', alarm: 'Falsa alarma.', alarmNote: 'Era real. Pero comprobar nunca cuesta nada.',
    remember: 'Recuerda', next: 'Siguiente', finish: 'Ver mi resultado', soundOn: 'Sonido activado', soundOff: 'Sonido desactivado', close: 'Salir del juego', you: 'Tú',
  },
  result: {
    day: 'Día {n}',
    titles: ['Te adoran.', 'Fácil de engañar.', 'Echando la siesta.', 'Vas despertando.', 'Difícil de engañar.', 'A ti no te engañan.'],
    fooledBy: 'Hoy contigo ha funcionado: {lever}.', alarms: 'Rechazaste algo real. Molesto, pero seguro.', perfect: 'Cinco de cinco. Ahora mira cómo le va a tu familia.',
    streak: { one: '{n} día seguido', many: '{n} días seguidos', other: '{n} días seguidos' },
    share: 'Compartir mi resultado', test: 'Prueba a alguien que quieres', testText: 'Quiero saber que nadie puede engañarte. Cinco mensajes, dos minutos, sin registro:',
    shareText: 'Nice Try, día {n}: {score}/5', shareAsk: '¿Los pillas todos?', copied: 'Copiado. Pégalo en cualquier chat.', copyFail: 'Copia este texto:', next: 'Cinco nuevos en {time}', again: 'Ya has jugado hoy. Así te fue.',
    more: 'Seguir entrenando', family: 'Crear un código familiar', back: 'Volver a la lista', done: 'Has acertado {score} de {all}.',
  },
  levers: { fear: 'el miedo', rush: 'la prisa', rank: 'la autoridad', greed: 'la codicia', heart: 'el amor' },
  practice: {
    solved: '{n} de {all}', start: 'Entrenar con esto', weak: 'Tu punto débil por ahora: {lever}. Empieza por las filas marcadas.',
    kinds: {
      bank: 'El banco que llama', family: 'El hijo con número nuevo', parcel: 'La tasa del paquete', state: 'Policía y Hacienda', work: 'El jefe y el empleo soñado', invest: 'La ganancia segura', market: 'Compradores y vendedores',
      tech: 'La ventana del virus', prize: '¡Has ganado!', romance: 'El desconocido perfecto', charity: 'La donación urgente', phone: 'El código de tu teléfono', home: 'Alquiler y facturas', school: 'El chat del colegio', travel: 'Hoteles y aparcamientos',
    },
  },
  family: {
    own: '¿Cómo te llaman en casa?', ownHint: 'Mamá, abuelo, Álex: el nombre que verán ellos.', names: '¿Quién más hay en tu familia?', namesHint: 'De una a siete personas. Solo letras, tal como los llamas.', name: 'Nombre {n}', examples: ['Mamá', 'Papá', 'Abuela'], add: 'Añadir una persona', remove: 'Quitar a {name}', me: '¿Cuál eres tú?', create: 'Crear el código', needTwo: 'Escribe tu nombre y al menos uno más.',
    invite: 'Ahora escanea esto con sus teléfonos', inviteHint: 'Hacedlo en la misma habitación. Su teléfono pedirá estas seis palabras:', inviteWarn: 'No envíes esta imagen y las seis palabras en el mismo chat.', link: 'Copiar el enlace de invitación', ready: 'Listo, ya están todos',
    joinTitle: 'Únete a tu familia', joinHint: 'Escribe las seis palabras del otro teléfono.', joinWord: 'Palabra {n}', joinButton: 'Unirme', joinWait: 'Abriendo', joinBad: 'Estas palabras no abren la invitación. Revísalas e inténtalo otra vez.', joinPaste: 'Tengo un enlace de invitación', pasteHint: 'Pega el enlace aquí', pasteBad: 'Esto no es un enlace de invitación.',
    mine: 'Tus palabras', mineHint: 'Dilas solo cuando tu familia pregunte. Nunca las digas primero.', theirs: '¿Quién te llama?', theirsHint: 'Pregunta: "¿Cuáles son tus palabras?" Tiene que decir estas:', before: 'Hace un momento:', left: 'Palabras nuevas en {time}', wrong: '¿Palabras equivocadas o ninguna? Cuelga y llama al número que conoces.',
    showInvite: 'Añadir otro teléfono', forget: 'Borrar el código de este teléfono', forgetAsk: '¿Borrar el código familiar de este teléfono? Los demás conservan el suyo.', yes: 'Sí, borrar', no: 'Conservarlo', clock: 'Si las palabras no coinciden, comprueba que los dos teléfonos ponen la hora automáticamente.',
    home: 'Añade esta página a la pantalla de inicio. Safari borra el código tras siete días sin visitas; la aplicación de la pantalla de inicio, no.', blocked: 'Este navegador no deja guardar nada, así que el código se perdería. Abre la página en una ventana normal.',
  },
  check: {
    label: 'El mensaje', placeholder: 'Pega aquí el texto con su enlace', button: 'Revisar', clear: 'Empezar de nuevo', titles: ['Sin señales conocidas.', 'Ten cuidado.', 'Parece una estafa.'],
    notes: [
      'Eso no es una garantía. Cada día aparecen trucos nuevos y solo conocemos los viejos. Si se trata de dinero o de un código, llama tú a la persona o a la empresa.',
      'Una señal no es una prueba, pero sí un motivo para parar. Contacta con el remitente por otra vía antes de hacer nada.',
      'No contestes, no toques, no pagues. Si pudiera ser importante, busca tú el número real y llama.',
    ],
    found: 'Lo que hemos visto', empty: 'Primero pega un mensaje.',
    flags: {
      lookalike: ['Un nombre prestado', 'La dirección usa un nombre conocido, pero no pertenece a esa empresa.'], hidden: ['Una dirección disfrazada', 'Está escrita para que no veas adónde lleva de verdad.'], short: ['Un enlace acortado', 'No ves adónde va hasta que ya estás allí.'],
      secret: ['Quiere un secreto', 'Nadie necesita que des códigos, contraseñas o datos de tu tarjeta por mensaje o por teléfono.'], silence: ['"No se lo digas a nadie"', 'El secreto está para que nadie te detenga. Cuéntaselo a alguien ahora mismo.'], safe: ['Una "cuenta segura"', 'No existe. El dinero va a parar al estafador.'],
      remote: ['Quiere ver tu pantalla', 'Esos programas entregan todo tu dispositivo.'], giftcard: ['Tarjetas regalo o criptomonedas', 'A los estafadores les gustan porque ese dinero no se recupera.'], newnumber: ['Un número nuevo', 'Llama al antiguo antes de creer al nuevo.'], newdetails: ['Datos bancarios nuevos', 'Confírmalo por teléfono, con un número que ya tengas.'],
      payfirst: ['Primero hay que pagar', 'Una tasa, una fianza o un préstamo van antes de lo prometido.'], profit: ['Ganancia garantizada', 'Nadie puede garantizar beneficios.'], prize: ['Un regalo de la nada', 'No puedes ganar algo en lo que no participaste.'], threat: ['Una amenaza', 'Algo está bloqueado, cancelado o sin pagar. El miedo está para que no lo compruebes.'],
      rush: ['Prisa', 'El plazo no te deja tiempo para preguntar a nadie.'], nocall: ['"No me llames"', 'Evitan la comprobación que los delataría.'], cheapaddress: ['Una dirección de usar y tirar', 'Las direcciones con este final son baratas y los estafadores las usan mucho.'], link: ['Un enlace', 'No lo abras desde aquí. Abre la aplicación o escribe tú la dirección.'],
    },
  },
  help: { country: '¿Dónde estás?', other: 'Otro país', call: 'Llamar', open: 'Abrir el sitio', checked: 'Comprobado el {date}.' },
  teams: {
    name: 'Empresa o equipo', nameHint: 'Solo letras.', make: 'Crear el enlace del simulacro', ready: 'Envía este enlace a tu equipo', copy: 'Copiar el enlace', drill: 'Simulacro de {name}', drillHint: 'Diez mensajes. Nadie ve tus respuestas a menos que envíes tú el código de tu resultado.', start: 'Empezar',
    codeTitle: 'El código de tu resultado', codeHint: 'Envíaselo a quien te invitó. Solo contiene qué respuestas acertaste.', copyCode: 'Copiar el código', paste: 'Códigos de resultado, uno por línea', pastePlaceholder: 'Pega los códigos que te envió tu equipo', show: 'Mostrar los resultados', people: 'Personas', average: 'Media', fooledShare: 'Picaron al menos una vez',
    byLever: 'Qué funciona con tu equipo', hardest: 'Los mensajes más difíciles', fooled: 'picó el {n} %', bad: { one: 'No se pudo leer {n} código', many: 'No se pudieron leer {n} códigos', other: 'No se pudieron leer {n} códigos' }, none: 'Pega al menos un código de resultado.', save: 'Descargar como tabla', nameTip: 'Puedes escribir un nombre antes del código: Ana NT-…', record: 'Registro de formación', person: 'Participante', right: 'Respuestas correctas', print: 'Imprimir o guardar en PDF', nobody: 'Participante {n}', wrongDrill: 'Estos códigos son de simulacros distintos. Revísalos de uno en uno.',
  },
  framed: 'Nice Try no funciona dentro de otros sitios. Ábrelo directamente.',
};
