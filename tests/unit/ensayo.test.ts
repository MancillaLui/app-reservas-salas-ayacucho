import { exigirHorario, permiteCambios } from '../../src/compartido/dominio/ensayo';

const lima=(hora:string)=>'2030-01-06T'+hora+':00-05:00';
test.each([['06:00','07:00'],['21:00','22:00'],['10:15','11:45']])('ensayo válido %s a %s',(a,b)=>{
  expect(()=>exigirHorario(lima(a),lima(b))).not.toThrow();
});
test.each([['05:59','07:00'],['21:00','22:01'],['10:00','10:59'],['21:00','06:00']])('rechaza %s a %s',(a,b)=>{
  expect(()=>exigirHorario(lima(a),lima(b))).toThrow();
});
test('el plazo de cambios incluye el límite exacto de dos horas',()=>{
  const limite=Date.parse(lima('16:00'));
  expect(permiteCambios(lima('18:00'),limite)).toBe(true);
  expect(permiteCambios(lima('18:00'),limite+1)).toBe(false);
});
