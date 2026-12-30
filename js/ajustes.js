// Todos los valores que se pueden tocar desde el panel.
// [clave, etiqueta, mínimo, máximo, paso, valor inicial]
export const GRUPOS = [
  ['Olas', [
    ['olaAltura', 'Altura de las olas', 0, 2.5, 0.05, 1],
    ['olaLargo', 'Longitud de las olas', 0.5, 2, 0.05, 1],
    ['olaVelocidad', 'Velocidad de las olas', 0, 2, 0.05, 1],
    ['olaPicada', 'Agua picada (olas cortas)', 0, 3, 0.05, 1],
    ['estelaFuerza', 'Fuerza de las estelas', 0, 3, 0.05, 1],
    ['estelaDura', 'Duración de las estelas', 0.2, 3, 0.05, 1],
  ]],
  ['Flotación', [
    ['flota', 'Flotabilidad', 4, 25, 0.5, 11],
    ['amortigua', 'Amortiguación', 0.2, 4, 0.05, 1.35],
    ['rebote', 'Rebote contra la ola', 0, 1.5, 0.05, 0.8],
    ['planeo', 'Planeo (sale del agua al correr)', 0, 1, 0.05, 0.5],
    ['frenaPicada', 'Pérdida de velocidad en agua picada', 0, 3, 0.05, 1],
    ['gravedad', 'Gravedad', 5, 16, 0.1, 9.8],
  ]],
  ['Motor', [
    ['vMin', 'Velocidad punta con medidor vacío (km/h)', 60, 140, 1, 104],
    ['vMax', 'Velocidad punta con medidor lleno (km/h)', 80, 200, 1, 134],
    ['acelera', 'Aceleración', 4, 30, 0.5, 21],
    ['aceleraExtra', 'Aceleración extra con medidor lleno', 0, 1, 0.05, 0.3],
    ['turbo', 'Impulso al hacer un truco', 0, 3, 0.1, 1],
    ['frenaSinGas', 'Frenada al soltar gas', 0.1, 2, 0.05, 0.8],
  ]],
  ['Giro', [
    ['giro', 'Giro normal (grados/s)', 15, 90, 1, 42],
    ['giroInclinado', 'Giro inclinado (grados/s)', 30, 150, 1, 84],
    ['giroSinGas', 'Giro sin gas', 0, 1, 0.05, 0.18],
    ['respuesta', 'Rapidez de respuesta', 1, 12, 0.25, 5],
    ['agarre', 'Agarre lateral', 0.5, 10, 0.1, 3],
    ['frenaInclinado', 'Frenada al inclinarse', 0, 2, 0.05, 0.62],
    ['derrape', 'Derrape de popa en curva', 0, 1.5, 0.05, 0.8],
    ['apoyo', 'Giro extra al soltar gas un instante', 0, 1, 0.05, 0.6],
    ['inclinaAuto', 'Inclinación automática a tope de giro', 0, 1, 0.05, 0.35],
  ]],
  ['Aire y trucos', [
    ['rampaImpulso', 'Impulso de las rampas', 0.5, 2, 0.05, 1],
    ['scrub', 'Tumbarla en la rampa: vuelo bajo y rápido', 0, 1.5, 0.05, 1],
    ['precarga', 'Precarga: salto más alto', 0, 1, 0.05, 0.3],
    ['aireGiro', 'Giro en el aire (grados/s)', 0, 90, 1, 22],
    ['frenaAire', 'Freno del aire en los saltos', 0, 5, 0.1, 2.4],
    ['golpe', 'Frenazo al caer de morro', 0, 1.5, 0.05, 1],
    ['zambulle', 'Zambullida al caer', 0, 2, 0.05, 1],
    ['brio', 'Tirón extra al salir del agua', 0, 2, 0.05, 0],
    ['trucoRapidez', 'Rapidez de los trucos', 0.5, 2, 0.05, 1],
    ['caidaGolpe', 'Choque de frente que te tira (km/h)', 40, 200, 1, 100],
    ['caidaTiempo', 'Tiempo caído (s)', 0.5, 5, 0.1, 2.4],
  ]],
  ['Medidor', [
    ['medBoya', 'Suma por boya correcta', 0, 40, 1, 10],
    ['medFallo', 'Resta por boya fallada', 0, 100, 1, 30],
    ['medTruco', 'Multiplicador de los trucos', 0, 3, 0.1, 1],
    ['calado', 'Motor calado (s)', 0, 5, 0.1, 2],
  ]],
  ['Cámara', [
    ['camDistancia', 'Distancia', 3, 14, 0.1, 6.8],
    ['camAltura', 'Altura', 1, 7, 0.1, 2.8],
    ['camCerca', 'Se acerca al ir despacio', 0, 0.8, 0.05, 0.5],
    ['camSuave', 'Rapidez con la que sigue la moto', 1, 12, 0.1, 3.6],
    ['camCampo', 'Campo de visión', 45, 95, 1, 62],
    ['desenfoque', 'Desenfoque de movimiento', 0, 2, 0.1, 1],
    ['camVelocidad', 'Efecto de velocidad', 0, 25, 1, 13],
  ]],
];

export const INICIAL = {};
for (const [, l] of GRUPOS) for (const p of l) INICIAL[p[0]] = p[5];

export const MARES = {
  Calma: { olaAltura: 0.35, olaPicada: 0.5 },
  Normal: { olaAltura: 1, olaPicada: 1 },
  Picada: { olaAltura: 1.05, olaPicada: 2.2 },
  Temporal: { olaAltura: 1.9, olaPicada: 1.6 },
};

export const A = { ...INICIAL }; // valores vivos
