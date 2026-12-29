// Hareketli arka planların şekilleri: 24x24'lük alana çizilmiş SVG yolları.

const CENTER = 12;

// Merkezden "radius" uzaklıkta, yukarıdan saat yönünde "degrees" açısındaki nokta
function point(radius, degrees) {
  const a = ((degrees - 90) * Math.PI) / 180;
  return `${(CENTER + radius * Math.cos(a)).toFixed(2)} ${(CENTER + radius * Math.sin(a)).toFixed(2)}`;
}

// Altı kollu kar tanesi; her kolda dışa açılan iki çift dal var (çizgi olarak çizilir).
export const SNOWFLAKE_PATH = [0, 60, 120, 180, 240, 300]
  .map((a) =>
    [
      `M${CENTER} ${CENTER}L${point(11, a)}`,
      `M${point(10.4, a - 17)}L${point(7.2, a)}L${point(10.4, a + 17)}`,
      `M${point(6.6, a - 18)}L${point(4.6, a)}L${point(6.6, a + 18)}`,
    ].join('')
  )
  .join('');

// Dört köşeli, içe kıvrık parıltı
export const SPARKLE_PATH =
  'M12 0C12.7 7.6 16.4 11.3 24 12C16.4 12.7 12.7 16.4 12 24C11.3 16.4 7.6 12.7 0 12C7.6 11.3 11.3 7.6 12 0Z';

// Klasik beş köşeli yıldız
export const STAR_PATH = `M${Array.from({ length: 10 }, (_, i) => point(i % 2 === 0 ? 11 : 4.9, i * 36)).join('L')}Z`;

// Baloncuğun sol üstündeki ışık yansıması
export const BUBBLE_SHINE_PATH = `M${point(7.8, -75)}A7.8 7.8 0 0 1 ${point(7.8, -20)}`;
