// Materials stay shared. Swapping daylight changes both the horizon and the fill on the same models.
const day = {
  haze:0xb1edff, sky:0x3cceff, zenith:0x2376ef, sea:0x159fe5, reef:0x14efcc,
  sun:0xffefd9, fill:0xdcedff, bounce:0x86cbff, intensity:2.75, ambient:1.56,
  clouds:0xfffaff, shade:0xccebff, fruit:0xff7721, petals:0xff5270
}
const mint = {...day, sky:0x39decf,zenith:0x2589df,sea:0x0ba8b8,reef:0x64ffd0,
  haze:0xc8fff2,fruit:0xe8eb2c,petals:0xff7648}
const peach = {...day, sky:0xffb38b,zenith:0x8a87eb,haze:0xffeac5,clouds:0xffedde,shade:0xffacc2,
  sun:0xffd092,fill:0xffddf8,bounce:0x9fb5ff,sea:0x438dc7,reef:0x7ce2ca,fruit:0xff6867,petals:0xffeee2}
const lilac = {...day, sky:0xa695fa,zenith:0x4c5ada,sea:0x3a55ca,reef:0x4cdbe5,clouds:0xfbe6ff,
  shade:0xe0c3ff,haze:0xf4d1ff,sun:0xffddb1,fill:0xcedbff,fruit:0x9375ff,petals:0xff98c5}
const dusk = {...peach,sky:0xf97678,zenith:0x6947bd,haze:0xffc597,sea:0x5854a5,reef:0xff9d93,
  intensity:2.3,ambient:1.35,sun:0xffb263,shade:0xec7097,clouds:0xffc887,lanterns:true}
const night = {...lilac,sky:0x1a4286,zenith:0x120c47,haze:0x397bbd,sea:0x133166,reef:0x137996,
  sun:0x85c7ff,fill:0x89bcff,bounce:0x979aff,ambient:1.23,intensity:1.65,clouds:0x7f84da,
  shade:0x6861ad,lanterns:true,night:true}

export const scenes = [
  [day,1,2,2,1], [day,0,1,6,4], [mint,2,0,7,2], [day,2,2,1,5], [peach,1,1,1,0],
  [{...day,petals:0xff4531,sky:0x44a9ff},0,4,3,6], [day,1,0,6,5], [peach,0,2,2,6],
  [mint,4,1,5,5], [peach,1,0,7,1], [{...day,haze:0xe2fbff},3,0,5,3],
  [{...lilac,fruit:0xfffee1},0,1,6,3], [lilac,2,2,7,6], [dusk,0,2,5,1], [night,1,0,6,7]
].map(([sky,...entry])=>({...sky,entry}))
