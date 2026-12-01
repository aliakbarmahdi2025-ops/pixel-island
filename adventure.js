(() => {
"use strict";
const canvas = document.getElementById("world");
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);
const WORLD = { w: 3200, h: 2400, tile: 48 };
const CAVE = { w: 1600, h: 1200 };
const SAVE_KEY = "pixelIsland_adventure_save_v1";
let viewW = innerWidth, viewH = innerHeight, dpr = 1;
const camera = { x: 0, y: 0 };
const player = { x: 1200, y: 900, speed: 190, size: 22, health: 5, maxHealth: 5, energy: 100, maxEnergy: 100, level: 1, xp: 0, skillPoints: 0, attackPower: 1, armorLevel: 0, coins: 0 };
let playerDebuffs = { slow: 0, blind: 0 };
function useEnergy(amount) {
  if (player.energy < amount) { showToast("انرژیت کافی نیست؛ استراحت کن یا غذا بخور ⚡"); return false; }
  player.energy = Math.max(0, player.energy - amount); updateUI(); return true;
}
function applyDebuff(type, duration) {
  if (!(type in playerDebuffs)) return;
  playerDebuffs[type] = Math.max(playerDebuffs[type], duration); updateDebuffUI();
  showToast(type === "slow" ? "سرعتت کم شد! 🐌" : "دیدت تار شد! 🌫️");
}
function updateDebuffUI() {
  const box = $("statusEffects"); if (!box) return; box.innerHTML = "";
  if (playerDebuffs.slow > 0) box.insertAdjacentHTML("beforeend", "<span class='status-buff' title='کندی'>🐌</span>");
  if (playerDebuffs.blind > 0) box.insertAdjacentHTML("beforeend", "<span class='status-buff' title='تاری دید'>🌫️</span>");
}
const bag = { wood: 0, stone: 0, iron: 0, crystal: 0, copperOre: 0, coal: 0, ironOre: 0, goldOre: 0, steelOre: 0, adamantiteOre: 0, copperIngot: 0, ironIngot: 0, goldIngot: 0, steelIngot: 0, adamantiteIngot: 0, furnaceItem: 0, potion: 0, egg: 0, milk: 0, carp:0, perch:0, trout:0, seeds: 0, wheat: 0, carrot: 0, strawberry: 0, fiber: 0, sand: 0, marble: 0, plank: 0, brick: 0, rope: 0, nail: 0, glass: 0, cloth: 0, marbleSlab: 0, ironParts: 0, templeFoundation: 0, templeColumn: 0, templeBeam: 0, templeMosaic: 0, templeBanner: 0 };
const chestStorage={};let fishingRodOwned=false,fishingCooldown=0;const CHEST_CAPACITY=150;const CHEST_POS={x:555,y:585};

const toolLevels = { axe: 0, pickaxe: 0, shovel: 0 };
let bridgeStage = 0; // 0 broken, 1 stone piers, 2 timber deck, 3 ancient seal complete
const TEMPLE={w:2200,h:1500,floors:5};
const TEMPLE_TRAPS=[{x:520,y:740,r:78,phase:0},{x:1450,y:740,r:78,phase:1.7},{x:1080,y:350,r:72,phase:3.1},{x:1080,y:1130,r:72,phase:4.6}];
let templeMode=false,templeFloor=1,templeUnlocked=1,templePuzzleSolved={},templeBosses={},templeRuneProgress={},templeRuneSolved={},templeSecrets={},templeEnemies=[],templeReturn={x:3040,y:1710},templeTrapCooldown=0;
let harvested = new Set(), caveHarvested = new Set();
let caveMode = false, caveReturn = {x:1200,y:900}, openedChests = [];
let caveResources = [], caveChests = [];let furnaces=[];
// Stage 51-A: mine state. caveMode stays true while inside the mine, so lighting, movement bounds and combat reuse the cave.
const MINE_FLOORS=110;   // declared here (not further down) because load() runs at startup, before the mine block is evaluated
let mineMode=false,mineFloor=1,mineMaxFloor=0,mineState={},mineData=null,templeKeyOwned=false,forestLootStash=null,mineBusy=false,mineBtnAction=null;
let resources = [];
let quests = { wood: 0, slime: 0, iron: 0, claimed: { wood: false, slime: false, iron: false } };
let dailyMissions = { day: 1, progress: { wood: 0, iron: 0, harvest: 0 }, claimed: { wood: false, iron: false, harvest: false } };
let npcMet = false, npcTalkIndex = 0;
let npcQuest = { accepted: false, progress: 0, claimed: false };
let homeLevel = 0, homeInterior = false, homeReturn = { x: 760, y: 590 };
let houseHeaterOn = false, isTvOn = false;
let tvForecast = { day: 0, weather: "sunny", mineLuck: "normal" };
let activeMineLuck = "normal", activeMineLuckDay = 0;

let townMode = false, townReturn = {x:2240,y:900}, townNpcIndex = 0;
let shopInteriorMode=false, shopInteriorType=null, shopInteriorReturn={x:800,y:875};
let restaurantMode=false,restaurantReturn={x:1200,y:1600},restaurantSelectedItem=null,restaurantBuffs={attack:0,speed:0};
let restaurantWaiter={x:245,y:430,targetX:245,targetY:430,timer:1};
let backpackTier = 0, furnitureOwned = {bed:false,table:false,chair:false};
const backpackCaps = [15,20,30];
const townFriendship = {mina:0,hana:0,nahid:0,saeed:0,rezaei:0,naderi:0};
const townStock = {bread:0,seeds:0,apple:0};
const RESTAURANT_MENU=[
{id:"nimehru",name:"نیمرو",icon:"🍳",price:15,desc:"انرژی +۱۵",energy:15},{id:"omelet",name:"املت",icon:"🥘",price:25,desc:"انرژی +۳۰",energy:30},{id:"fries",name:"سیب‌زمینی سرخ‌شده",icon:"🍟",price:20,desc:"انرژی +۲۰",energy:20},{id:"pizza",name:"پیتزا",icon:"🍕",price:60,desc:"انرژی +۵۰، جان +۱",energy:50,health:1},{id:"kebab",name:"کباب کوبیده",icon:"🍢",price:80,desc:"انرژی +۶۰، قدرت حمله +۱ (۵ دقیقه)",energy:60,attack:300},{id:"ghormeh",name:"قورمه سبزی",icon:"🥣",price:70,desc:"انرژی +۵۰، جان +۲",energy:50,health:2},{id:"salad_shirazi",name:"سالاد شیرازی",icon:"🥗",price:30,desc:"انرژی +۲۰، سرعت +۱۰٪",energy:20,speed:120},{id:"soup",name:"سوپ جو",icon:"🍲",price:25,desc:"انرژی +۲۵، جان +۱",energy:25,health:1},{id:"cake",name:"کیک شکلاتی",icon:"🍰",price:40,desc:"انرژی +۴۰",energy:40},{id:"tea",name:"چای",icon:"☕",price:10,desc:"انرژی +۱۰",energy:10}
];
const TOWN = {w:2400,h:1800};
const townPeople = [
{id:"mina",name:"مینا",role:"همسایه مهربان",x:450,y:650,color:"#d94f91",hair:"#693b39"},
{id:"hana",name:"حنا",role:"خواهر مینا",x:550,y:700,color:"#348fc0",hair:"#292431"},
{id:"nahid",name:"ناهید",role:"مادر مینا و حنا",x:350,y:750,color:"#9b3e60",hair:"#673b40"},
{id:"saeed",name:"سعید",role:"نگهبان شهر",x:1200,y:1450,color:"#33465b",hair:"#28252b"},
{id:"rezaei",name:"خانم رضایی",role:"نجار روستا",x:1850,y:900,color:"#4b8b50",hair:"#74483a"},
{id:"naderi",name:"آقای نادری",role:"فروشنده و بذر‌فروش",x:1850,y:600,color:"#52677a",hair:"#302b2b"}
];

let worldClock = 9 * 60, worldDay = 1, selectedFarmPlot = -1, selectedCrop = "carrot";
let inventoryOrder = [], inventorySelected = null;
const FARM_CROPS = {
 wheat:{name:"گندم",icon:"🌾",season:"spring",days:3,price:8,seed:4,color:"#d8bf70"},
 carrot:{name:"هویج",icon:"🥕",season:"spring",days:2,price:10,seed:5,color:"#e58a42"},
 potato:{name:"سیب‌زمینی",icon:"🥔",season:"spring",days:4,price:18,seed:8,color:"#b68a54"},
 cauliflower:{name:"گل‌کلم",icon:"🥦",season:"spring",days:6,price:35,seed:13,color:"#d8dfb5"},
 strawberry:{name:"توت‌فرنگی",icon:"🍓",season:"spring",days:5,regrow:3,price:22,seed:12,color:"#dc5265"},
 tomato:{name:"گوجه‌فرنگی",icon:"🍅",season:"summer",days:5,regrow:3,price:20,seed:10,color:"#d94d3f"},
 corn:{name:"ذرت",icon:"🌽",season:"summer",days:7,regrow:4,price:28,seed:14,color:"#e5c64b"},
 melon:{name:"خربزه",icon:"🍈",season:"summer",days:8,price:45,seed:18,color:"#83b86b"},
 pepper:{name:"فلفل",icon:"🫑",season:"summer",days:4,regrow:3,price:18,seed:9,color:"#4f9b53"},
 pumpkin:{name:"کدوحلوایی",icon:"🎃",season:"autumn",days:9,price:60,seed:22,color:"#e58b35"},
 grape:{name:"انگور",icon:"🍇",season:"autumn",days:6,regrow:3,price:30,seed:15,color:"#7656a5"},
 eggplant:{name:"بادمجان",icon:"🍆",season:"autumn",days:5,regrow:3,price:25,seed:12,color:"#7652a0"},
 snowturnip:{name:"شلغم برفی",icon:"❄️",season:"winter",days:6,price:40,seed:16,color:"#d9e4e8"}
};
// ── Experimental farm artwork assets (test branch only) ──
let soilImg = new Image();
let strawberryImg = new Image();
let strawberryBoxes = [];
const SOIL_PATTERN_MODE = "mirror2x2";

soilImg.onload = () => console.log("Soil texture loaded");
soilImg.onerror = () => console.warn("Soil texture missing; original soil renderer remains active");
soilImg.src = "assets/soil.png";

strawberryImg.onload = () => {
  strawberryBoxes = [];
  try {
    const scanCanvas = document.createElement("canvas");
    scanCanvas.width = strawberryImg.naturalWidth;
    scanCanvas.height = strawberryImg.naturalHeight;
    const scanCtx = scanCanvas.getContext("2d");
    if (!scanCtx || !scanCanvas.width || !scanCanvas.height) throw new Error("Invalid sprite sheet canvas");
    scanCtx.drawImage(strawberryImg, 0, 0);
    const frameW = Math.floor(scanCanvas.width / 4);
    if (frameW < 1) throw new Error("Sprite sheet is too small");
    for (let i = 0; i < 4; i++) {
      const sx = i * frameW;
      const pixels = scanCtx.getImageData(sx, 0, frameW, scanCanvas.height).data;
      let minX = frameW, minY = scanCanvas.height, maxX = -1, maxY = -1;
      for (let y = 0; y < scanCanvas.height; y++) {
        for (let x = 0; x < frameW; x++) {
          if (pixels[(y * frameW + x) * 4 + 3] > 10) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      strawberryBoxes.push(maxX >= minX && maxY >= minY
        ? { sx: sx + minX, sy: minY, sw: maxX - minX + 1, sh: maxY - minY + 1 }
        : null);
    }
    console.log("Strawberry sprite frames scanned");
  } catch (e) {
    strawberryBoxes = [];
    console.warn("Strawberry sprite scan failed; procedural fallback remains active", e);
  }
};
strawberryImg.onerror = () => {
  strawberryBoxes = [];
  console.warn("Strawberry sprite sheet missing; procedural fallback remains active");
};
strawberryImg.src = "assets/strawberry.png";

const FARM_SEASONS={spring:"بهار 🌸",summer:"تابستان ☀️",autumn:"پاییز 🍂",winter:"زمستان ❄️"};

/* Stage 60 — seasonal four-season outdoor weather */
let currentWeather = "sunny";
let weatherTimer = 300;
let weatherTransition = 1;
let lightningFlash = 0;
let weatherParticles = [];

function updateWeather(dt) {
  weatherTimer -= dt;
  if (weatherTimer <= 0) {
    weatherTimer = 180 + Math.random() * 240;
    const season = getFarmSeason();
    const seasonalChoices = {
      spring: ["sunny", "sunny", "rain", "rain", "cloudy", "thunder"],
      summer: ["sunny", "sunny", "sunny", "cloudy", "thunder"],
      autumn: ["windy", "windy", "fog", "rain", "cloudy", "sunny"],
      winter: ["snow", "snow", "snow", "cloudy", "fog", "sunny"]
    };
    const choices = seasonalChoices[season] || seasonalChoices.spring;
    const nextWeather = choices[Math.floor(Math.random() * choices.length)];
    if (nextWeather !== currentWeather) {
      currentWeather = nextWeather;
      weatherTransition = 0;
      // Never let particles from the previous weather remain in the new effect.
      weatherParticles.length = 0;
      const messages = {
        rain: "باران شروع شد 🌧️ (مزرعه خودکار آبیاری شد)",
        thunder: "طوفان و رعد و برق شروع شد ⛈️",
        sunny: "آسمان صاف شد ☀️",
        cloudy: "هوا ابری شد ☁️",
        snow: "برف شروع به باریدن کرد ❄️",
        fog: "مه غلیظی جنگل رو فرا گرفت 🌫️",
        windy: "باد پاییزی برگ‌ها رو با خودش می‌بره 🍂"
      };
      showToast(messages[currentWeather] || "هوا عوض شد");
    }
  }

  weatherTransition = Math.min(1, weatherTransition + dt * 0.5);
  lightningFlash = Math.max(0, lightningFlash - dt * 2.5);
  if (currentWeather === "thunder" && Math.random() < dt * 0.15) {
    lightningFlash = 1;
    playGameSound("attack");
  }

  // Rain and thunderstorms water growing crops without consuming watering-can water.
  if (currentWeather === "rain" || currentWeather === "thunder") {
    for (const p of farmPlots) {
      if (p.state === "growing" && p.wateredDay !== worldDay) p.wateredDay = worldDay;
    }
  }

  const particleLimit = currentWeather === "thunder" ? 150
    : currentWeather === "rain" ? 80
    : currentWeather === "snow" ? 100
    : currentWeather === "windy" ? 40 : 0;

  while (weatherParticles.length < Math.floor(particleLimit * weatherTransition)) {
    const snow = currentWeather === "snow";
    const leaf = currentWeather === "windy";
    weatherParticles.push({
      x: camera.x + Math.random() * viewW * 1.5 - viewW * 0.25,
      y: camera.y - Math.random() * viewH,
      speed: snow ? 28 + Math.random() * 42 : leaf ? 22 + Math.random() * 34 : 600 + Math.random() * 400,
      wind: leaf ? -90 - Math.random() * 210 : snow ? (Math.random() - 0.5) * 45 : currentWeather === "thunder" ? -200 : -50,
      drift: Math.random() * Math.PI * 2,
      size: snow ? 2 + Math.random() * 2 : leaf ? 3 + Math.random() * 2 : 2,
      type: snow ? "snow" : leaf ? "leaf" : "rain",
      color: Math.random() < 0.5 ? "#c9783f" : "#c5a34d"
    });
  }

  for (let i = weatherParticles.length - 1; i >= 0; i--) {
    const p = weatherParticles[i];
    p.drift += dt * (p.type === "snow" ? 1.8 : 2.4);
    p.x += (p.wind + (p.type === "snow" ? Math.sin(p.drift) * 18 : p.type === "leaf" ? Math.sin(p.drift) * 24 : 0)) * dt;
    p.y += (p.type === "leaf" ? p.speed * 0.45 : p.speed) * dt;
    if (p.y > camera.y + viewH + 55 || p.x < camera.x - 120 || p.x > camera.x + viewW + 120) {
      weatherParticles.splice(i, 1);
    }
  }
}

function drawWeather() {
  // Fog is a soft screen layer; keep it behind the visible weather particles.
  if (currentWeather === "fog") {
    const fogAlpha = 0.34 * weatherTransition;
    ctx.fillStyle = `rgba(195, 207, 213, ${fogAlpha})`;
    ctx.fillRect(0, 0, viewW, viewH);
    const fogBand = ctx.createLinearGradient(0, viewH * 0.25, 0, viewH * 0.85);
    fogBand.addColorStop(0, "rgba(220,230,232,0)");
    fogBand.addColorStop(0.5, `rgba(220,230,232,${0.22 * weatherTransition})`);
    fogBand.addColorStop(1, "rgba(220,230,232,0)");
    ctx.fillStyle = fogBand;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (currentWeather === "cloudy" || currentWeather === "rain" || currentWeather === "thunder" || currentWeather === "snow") {
    const cloudAlpha = currentWeather === "thunder" ? 0.32
      : currentWeather === "cloudy" ? 0.13
      : currentWeather === "snow" ? 0.12 : 0.22;
    ctx.fillStyle = `rgba(20, 30, 40, ${cloudAlpha * weatherTransition})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  ctx.save();
  for (const p of weatherParticles) {
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -50 || sx > viewW + 50 || sy < -50 || sy > viewH + 50) continue;
    if (p.type === "rain") {
      ctx.strokeStyle = "rgba(170, 200, 255, 0.62)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + p.wind * 0.03, sy + 15);
      ctx.stroke();
    } else if (p.type === "snow") {
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      const size = p.size || 3;
      ctx.fillRect(Math.round(sx), Math.round(sy), size, size);
    } else if (p.type === "leaf") {
      ctx.fillStyle = p.color || "#c9783f";
      ctx.fillRect(Math.round(sx), Math.round(sy), p.size || 4, 2);
    }
  }
  ctx.restore();

  if (lightningFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.8, lightningFlash * 0.8)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

let farmSeedStock=Object.fromEntries(Object.keys(FARM_CROPS).map(k=>[k,0]));
let wateringCanWater=20;
const WATERING_CAN_MAX=20;
const farmPlots = [];
const LIVESTOCK_PEN = { x: 980, y: 700 };
let livestock = { chickens: 0, cows: 0, chickenFedDay: -1, cowFedDay: -1, chickenDays: 0, cowDays: 0, eggsReady: 0, milkReady: 0 };

const playerHome = { x: 700, y: 520 };
const samanHome = { x: 1900, y: 450 };
const forestNpc = { x: 1320, y: 1010, name: "سامان", role: "پیر دانای جنگل" };
let enemies = [], caveEnemies = [], lootDrops = [];
let attackCooldown = 0, attackFlash = 0, damageCooldown = 0;
// Stage 61 — combat feedback: camera shake, floating damage numbers and hit sparks.
let screenShake = 0;
let floatingTexts = [];
function spawnDamageText(x, y, text, color = "#ffffff") {
  floatingTexts.push({x, y, text, color, life:0.8, maxLife:0.8, vy:-60, vx:(Math.random()-0.5)*40});
}
function spawnHitSpark(x, y) {
  if (typeof FX !== "undefined" && FX.level <= 0) return;
  for (let i=0; i<8; i++) {
    const angle=Math.random()*Math.PI*2;
    const speed=50+Math.random()*150;
    if (typeof addPart === "function") addPart({
      k:3, x, y, vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed,
      life:0.3, max:0.3, c:Math.random()<0.5 ? "#ffffff" : "#ffd700"
    });
  }
}
function updateCombatEffects(dt) {
  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt*30);
  for (let i=floatingTexts.length-1; i>=0; i--) {
    const ft=floatingTexts[i];
    ft.life-=dt; ft.y+=ft.vy*dt; ft.x+=ft.vx*dt;
    if (ft.life<=0) floatingTexts.splice(i,1);
  }
}
function drawCombatTexts() {
  for (const ft of floatingTexts) {
    const sx=ft.x-camera.x, sy=ft.y-camera.y;
    const alpha=Math.min(1,ft.life/(ft.maxLife*0.5));
    ctx.save(); ctx.globalAlpha=alpha; ctx.font="bold 18px Tahoma"; ctx.textAlign="center";
    ctx.lineWidth=3; ctx.strokeStyle="#000000"; ctx.strokeText(ft.text,sx,sy);
    ctx.fillStyle=ft.color; ctx.fillText(ft.text,sx,sy); ctx.restore();
  }
}
let move = { x: 0, y: 0 };
let moveTarget = null, selectedTool = "hand", interactionTimer = 0;
const TOOL_INFO = {
 hand:{icon:"🖐️",label:"دست خالی"}, fishingRod:{icon:"🎣",label:"چوب ماهیگیری"}, axe:{icon:"🪓",label:"تبر"}, pickaxe:{icon:"⛏️",label:"کلنگ"},
 shovel:{icon:"🪏",label:"بیل"}, watering:{icon:"💧",label:"آب‌پاش"}, scythe:{icon:"🌾",label:"داس"},
 sword:{icon:"⚔️",label:"شمشیر"}, seeds:{icon:"🌱",label:"بذر"}
};
let toastTimer = 0;
let lastTime = 0;
let animTime = 0, playerMoving = false, playerFacing = "down";
let playerActionTimer = 0, playerActionDuration = 0.32, playerActionType = "";

/* Stage 38 — lightweight Web Audio soundscape. Audio starts only after a user gesture. */
const gameAudio = {ctx:null,master:null,ambience:null,noise:null,enabled:false,unlocked:false,stepTimer:0,birdTimer:4,musicTimer:0,lastZone:"",lastNight:false};
function audioReady(){
  if(!gameAudio.ctx){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    const ctx=new AC(),master=ctx.createGain();master.gain.value=.92;master.connect(ctx.destination);
    const ambience=ctx.createGain();ambience.gain.value=0;ambience.connect(master);
    const low=ctx.createOscillator(),mid=ctx.createOscillator(),filter=ctx.createBiquadFilter(),toneGain=ctx.createGain();
    low.type="sine";low.frequency.value=72;mid.type="triangle";mid.frequency.value=108;
    filter.type="lowpass";filter.frequency.value=420;toneGain.gain.value=.14;
    low.connect(toneGain);mid.connect(toneGain);toneGain.connect(filter);filter.connect(ambience);
    low.start();mid.start();
    const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.22;
    const noise=ctx.createBufferSource(),noiseFilter=ctx.createBiquadFilter(),noiseGain=ctx.createGain();
    noise.buffer=buffer;noise.loop=true;noiseFilter.type="lowpass";noiseFilter.frequency.value=650;noiseGain.gain.value=.14;
    noise.connect(noiseFilter);noiseFilter.connect(noiseGain);noiseGain.connect(ambience);noise.start();
    gameAudio.ctx=ctx;gameAudio.master=master;gameAudio.ambience=ambience;gameAudio.noise=noiseGain;
  }
  if(gameAudio.ctx.state==="suspended")gameAudio.ctx.resume();
  gameAudio.unlocked=true;return true;
}
function setGameSound(on){
  if(on&&!audioReady()){showToast("مرورگرت از صدای بازی پشتیبانی نمی‌کند");return;}
  gameAudio.enabled=!!on;
  if(gameAudio.master)gameAudio.master.gain.setTargetAtTime(on ? 0.92 : 0,gameAudio.ctx.currentTime,.08);
  $("soundBtn").textContent=on?"🔊 صدا روشن":"🔇 صدا خاموش";
  $("soundBtn").setAttribute("aria-pressed",String(!!on));
  try{localStorage.setItem("pixelIsland_sound_enabled",on?"1":"0");}catch(e){}
  if(on){soundTone(660,.18,"sine",.18,180);showToast("صدای بازی فعال شد 🎵");}
}
function soundTone(freq,duration,type="sine",volume=.12,slide=0){
  if(!gameAudio.enabled||!audioReady())return;
  const ctx=gameAudio.ctx,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,ctx.currentTime);
  if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(35,freq+slide),ctx.currentTime+duration);
  gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(Math.max(.001,Math.min(.42,volume*2.2)),ctx.currentTime+.012);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
  osc.connect(gain);gain.connect(gameAudio.master);osc.start();osc.stop(ctx.currentTime+duration+.03);
}
function playGameSound(kind){
  if(!gameAudio.enabled)return;
  if(kind==="step"){soundTone(caveMode?105:155,.075,"triangle",.045,-35);}
  else if(kind==="gather"){soundTone(520,.09,"triangle",.10,-170);soundTone(760,.07,"sine",.045,-260);}
  else if(kind==="attack"){soundTone(180,.13,"sawtooth",.10,95);soundTone(90,.12,"triangle",.055,-35);}
  else if(kind==="pickup"){soundTone(660,.12,"sine",.09,210);}
  else if(kind==="water"){soundTone(900,.16,"sine",.055,-480);}
}
function audioEnvironment(dt){
  if(!gameAudio.enabled||!gameAudio.ctx)return;
  const cave=caveMode||templeMode,night=!cave&&!townMode&&!homeInterior&&(worldClock>=20*60||worldClock<6*60);
  const zone=cave?"cave":townMode?"town":homeInterior?"home":night?"night":"forest";
  if(zone!==gameAudio.lastZone||night!==gameAudio.lastNight){
    gameAudio.lastZone=zone;gameAudio.lastNight=night;
    const ctx=gameAudio.ctx;
    const level=cave ? 0.34 : night ? 0.17 : townMode ? 0.14 : homeInterior ? 0.09 : 0.25;
    gameAudio.ambience.gain.setTargetAtTime(level,ctx.currentTime,1.1);
    gameAudio.noise.gain.setTargetAtTime(cave ? 0.10 : night ? 0.11 : 0.24,ctx.currentTime,1.2);
  }
  if(playerMoving){
    gameAudio.stepTimer-=dt;
    if(gameAudio.stepTimer<=0){playGameSound("step");gameAudio.stepTimer=caveMode ? 0.48 : 0.38;}
  }else gameAudio.stepTimer=0;
  if(zone==="forest"||zone==="town"){
    gameAudio.birdTimer-=dt;
    if(gameAudio.birdTimer<=0){
      const f=zone==="town"?1100:1450;
      soundTone(f+Math.random()*650,.16,"sine",.025,Math.random()<.5?-400:350);
      gameAudio.birdTimer=5+Math.random()*9;
    }
  }else if(zone==="cave"&&Math.random()<dt*.12){
    soundTone(380+Math.random()*260,.28,"sine",.018,-180);
  }
  gameAudio.musicTimer-=dt;
  if(gameAudio.musicTimer<=0){
    if(!cave&&!night){soundTone(220,.9,"sine",.018,55);soundTone(330,1.1,"sine",.012,40);}
    else if(night){soundTone(164,.95,"sine",.018,24);}
    else if(cave){soundTone(82,.8,"sine",.022,-12);}
    gameAudio.musicTimer=zone==="cave"?7:10;
  }
}

function triggerPlayerAction(type, duration = 0.32) {
  playerActionType = type; playerActionDuration = duration; playerActionTimer = duration;
}

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  viewW = innerWidth; viewH = innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize);
resize();

let seed = 20261109;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function makeWorld() {
  // Resource IDs must describe the same world after loading any saved position.
  // Keep the original new-game layout so existing harvested IDs remain useful.
  seed = 20261109;
  resources = [];
  for (let i = 0; i < 190; i++) {
    const x = 100 + rand() * (WORLD.w - 200);
    const y = 100 + rand() * (WORLD.h - 200);
    if (Math.abs(x-2700)<105 || Math.hypot(x - 1200, y - 900) < 130 || Math.hypot(x-playerHome.x,y-playerHome.y)<155 || Math.hypot(x-samanHome.x,y-samanHome.y)<155) continue;
    const type = rand() < 0.72 ? "tree" : "stone";
    resources.push({ id: "node-" + i, x, y, type, hp: type === "tree" ? 3 : 4, max: type === "tree" ? 3 : 4 });
  }
  for (let i = 0; i < 30; i++) {
    const x = 120 + rand() * (WORLD.w - 240), y = 120 + rand() * (WORLD.h - 240);
    if (Math.abs(x-2700)<105 || Math.hypot(x-playerHome.x,y-playerHome.y)<145 || Math.hypot(x-samanHome.x,y-samanHome.y)<145) continue;
    resources.push({ id: "iron-" + i, x, y, type: "iron", hp: 5, max: 5 });
  }
  for (let i = 0; i < 48; i++) {
    const x=100+rand()*(WORLD.w-200),y=100+rand()*(WORLD.h-200);
    if(Math.abs(x-2700)<105||Math.hypot(x-playerHome.x,y-playerHome.y)<175||Math.hypot(x-samanHome.x,y-samanHome.y)<150)continue;
    resources.push({id:"fiber-bush-"+i,x,y,type:"bush",hp:2,max:2});
  }
  for (let i = 0; i < 24; i++) {
    const x=100+rand()*(WORLD.w-200),y=100+rand()*(WORLD.h-200);
    if(Math.abs(x-2700)<105||Math.hypot(x-playerHome.x,y-playerHome.y)<175)continue;
    resources.push({id:"sand-pile-"+i,x,y,type:"sand",hp:3,max:3});
  }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.player) {
      Object.assign(player, data.player);
      player.armorLevel = Math.max(0, Math.min(2, Number(data.player.armorLevel) || 0));
      player.maxEnergy = Math.max(1, Math.min(200, Number(data.player.maxEnergy) || 100));
      player.energy = Math.max(0, Math.min(player.maxEnergy, Number.isFinite(Number(data.player.energy)) ? Number(data.player.energy) : player.maxEnergy));
      if (!Object.prototype.hasOwnProperty.call(data.player, "skillPoints")) player.skillPoints = Math.max(0, player.level - 1);
    }
    if (data.bag) Object.assign(bag, data.bag);
    if(data.chestStorage&&typeof data.chestStorage==="object")Object.keys(data.chestStorage).forEach(k=>chestStorage[k]=Math.max(0,Number(data.chestStorage[k])||0));
    fishingRodOwned=!!data.fishingRodOwned;
    if(!Number.isFinite(Number(data.backpackTier)))backpackTier=0;
    if(Array.isArray(data.furnaces))furnaces=data.furnaces.filter(f=>f&&Number.isFinite(f.x)&&Number.isFinite(f.y)).map(f=>({...f,remaining:Math.max(0,Number(f.remaining)||0),ready:!!f.ready}));
    if (data.toolLevels) Object.keys(toolLevels).forEach(k => toolLevels[k] = Math.max(0, Math.min(2, Number(data.toolLevels[k]) || 0)));
    bridgeStage = Math.max(0, Math.min(3, Number(data.bridgeStage) || 0));
    templeMode=!!data.templeMode;templeFloor=Math.max(1,Math.min(TEMPLE.floors,Number(data.templeFloor)||1));templeUnlocked=Math.max(1,Math.min(TEMPLE.floors,Number(data.templeUnlocked)||1));
    templePuzzleSolved=data.templePuzzleSolved&&typeof data.templePuzzleSolved==="object"?data.templePuzzleSolved:{};
    templeBosses=data.templeBosses&&typeof data.templeBosses==="object"?data.templeBosses:{};
    templeRuneProgress=data.templeRuneProgress&&typeof data.templeRuneProgress==="object"?data.templeRuneProgress:{};
    templeRuneSolved=data.templeRuneSolved&&typeof data.templeRuneSolved==="object"?data.templeRuneSolved:{};
    templeSecrets=data.templeSecrets&&typeof data.templeSecrets==="object"?data.templeSecrets:{};
    if(data.templeReturn)templeReturn=data.templeReturn;
    if (Array.isArray(data.harvested)) harvested = new Set(data.harvested);
    if (Array.isArray(data.caveHarvested)) caveHarvested = new Set(data.caveHarvested);
    if (Array.isArray(data.lootDrops)) lootDrops = data.lootDrops.filter(d => d && Number.isFinite(d.x) && Number.isFinite(d.y) && ["coin","stone","iron","crystal","potion"].includes(d.type));
    caveMode = !!data.caveMode; if(data.caveReturn)caveReturn=data.caveReturn; if(Array.isArray(data.openedChests))openedChests=data.openedChests; loadMineData(data.mine);
    if(data.quests)quests={...quests,...data.quests,claimed:{...quests.claimed,...(data.quests.claimed||{})}};
    if(data.dailyMissions&&typeof data.dailyMissions==="object")dailyMissions={...dailyMissions,...data.dailyMissions,progress:{...dailyMissions.progress,...(data.dailyMissions.progress||{})},claimed:{...dailyMissions.claimed,...(data.dailyMissions.claimed||{})}};
    npcMet = !!data.npcMet; npcTalkIndex = Number.isInteger(data.npcTalkIndex) ? data.npcTalkIndex : 0;
    if (data.npcQuest) npcQuest = { ...npcQuest, ...data.npcQuest };
    homeLevel = Math.max(0, Math.min(3, Number(data.homeLevel) || 0));
    if(Number.isFinite(Number(data.backpackTier))) backpackTier=Math.max(0,Math.min(2,Number(data.backpackTier))); else backpackTier=0;
    if(Array.isArray(data.inventoryOrder))inventoryOrder=data.inventoryOrder.filter(v=>typeof v==="string");
    if(data.furnitureOwned) furnitureOwned={...furnitureOwned,...data.furnitureOwned};
    homeInterior = !!data.homeInterior; if (data.homeReturn) homeReturn = data.homeReturn;
    houseHeaterOn = !!data.houseHeaterOn;
    if(data.tvForecast&&typeof data.tvForecast==="object") tvForecast={day:Math.max(0,Math.floor(Number(data.tvForecast.day)||0)),weather:["sunny","rain","cloudy","thunder","snow","fog","windy"].includes(data.tvForecast.weather)?data.tvForecast.weather:"sunny",mineLuck:["normal","lucky","dangerous","cursed"].includes(data.tvForecast.mineLuck)?data.tvForecast.mineLuck:"normal"};
    activeMineLuck=["normal","lucky","dangerous","cursed"].includes(data.activeMineLuck)?data.activeMineLuck:"normal";
    activeMineLuckDay=Math.max(0,Math.floor(Number(data.activeMineLuckDay)||0));
    townMode=!!data.townMode;if(data.townReturn)townReturn=data.townReturn;if(data.townFriendship)Object.assign(townFriendship,data.townFriendship);if(data.townStock)Object.assign(townStock,data.townStock);
    if(Number.isFinite(data.worldClock))worldClock=data.worldClock;if(Number.isFinite(data.worldDay))worldDay=data.worldDay;
    if(activeMineLuckDay!==worldDay) { activeMineLuck="normal"; activeMineLuckDay=worldDay; }
    if(["sunny","rain","cloudy","thunder","snow","fog","windy"].includes(data.currentWeather))currentWeather=data.currentWeather;
    wateringCanWater=Number.isFinite(data.wateringCanWater)?Math.max(0,Math.min(WATERING_CAN_MAX,Math.floor(data.wateringCanWater))):WATERING_CAN_MAX;
    if(data.farmSeedStock&&typeof data.farmSeedStock==="object")Object.keys(farmSeedStock).forEach(k=>farmSeedStock[k]=Math.max(0,Number(data.farmSeedStock[k])||0));
    if((bag.seeds||0)>0){farmSeedStock.carrot+=(bag.seeds||0);bag.seeds=0;}
    if(Array.isArray(data.farmPlots)){farmPlots.length=0;data.farmPlots.forEach((p,i)=>{if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){const plot={...p,id:Number.isFinite(p.id)?p.id:i,tilledDay:Number.isFinite(p.tilledDay)?p.tilledDay:-1};if(Math.hypot(plot.x-LIVESTOCK_PEN.x,plot.y-LIVESTOCK_PEN.y)<150){plot.x+=220+(i%3)*64;plot.y+=Math.floor(i/3)*64;}farmPlots.push(plot);}});}
    if(data.livestock&&typeof data.livestock==="object")livestock={...livestock,...data.livestock};
    livestock.chickens=Math.max(0,Math.min(4,Number(livestock.chickens)||0));
    livestock.cows=Math.max(0,Math.min(2,Number(livestock.cows)||0));
    livestock.chickenFedDay=Number.isFinite(Number(livestock.chickenFedDay))?Number(livestock.chickenFedDay):-1;
    livestock.cowFedDay=Number.isFinite(Number(livestock.cowFedDay))?Number(livestock.cowFedDay):-1;
    ["chickenDays","cowDays","eggsReady","milkReady"].forEach(k=>livestock[k]=Math.max(0,Math.min(999,Number(livestock[k])||0)));
    selectedFarmPlot=farmPlots.length?0:-1;
  } catch (e) { console.warn("Save could not be loaded", e); }
}
// Manual save, autosave and backup export must serialize identical game state.
function createSaveData() {
  return {
      player: { x: player.x, y: player.y, health: player.health, maxHealth: player.maxHealth, energy: player.energy, maxEnergy: player.maxEnergy, speed: player.speed, level: player.level, xp: player.xp, skillPoints: player.skillPoints, attackPower: player.attackPower, armorLevel: player.armorLevel || 0, coins: player.coins },
      bag, chestStorage, fishingRodOwned, furnaces, toolLevels, inventoryOrder, bridgeStage, templeMode, templeFloor, templeUnlocked, templePuzzleSolved, templeBosses, templeRuneProgress, templeRuneSolved, templeSecrets, templeReturn, harvested: [...harvested], caveHarvested: forestCaveSaved(), lootDrops: mineMode?(forestLootStash||[]):lootDrops, mine: mineSaveData(), caveMode, caveReturn, openedChests, quests, dailyMissions, npcMet, npcTalkIndex, npcQuest, homeLevel, backpackTier, furnitureOwned, homeInterior, homeReturn, houseHeaterOn, tvForecast, activeMineLuck, activeMineLuckDay, currentWeather, townMode, townReturn, townFriendship, townStock, worldClock, worldDay, wateringCanWater, farmPlots, farmSeedStock, livestock
  };
}
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(createSaveData()));
    showToast("پیشرفتت ذخیره شد 💾");
  } catch (e) { showToast("ذخیره انجام نشد؛ فضای مرورگر را بررسی کن"); }
}
function exportSaveBackup() {
  try {
    saveQuietly();
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw)throw new Error("No save data");
    const backup={format:"pixel-island-save-backup",version:1,game:"Pixel Island: Adventure",exportedAt:new Date().toISOString(),save:JSON.parse(raw)};
    const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="pixel-island-backup-"+new Date().toISOString().slice(0,10)+".json";
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    showToast("نسخه پشتیبان آماده شد؛ فایل را نگه دار 💾");
  } catch(e) { console.warn("Backup export failed",e);showToast("ساخت نسخه پشتیبان ناموفق بود"); }
}
function importSaveBackup(file) {
  if(!file)return;
  if(file.size>5*1024*1024){showToast("حجم فایل پشتیبان بیش از حد مجاز است");$("importSaveFile").value="";return;}
  const reader=new FileReader();
  reader.onload=()=>{
    try {
      const parsed=JSON.parse(String(reader.result||""));
      const data=parsed&&parsed.format==="pixel-island-save-backup"?parsed.save:parsed;
      if(!data||typeof data!=="object"||!data.player||typeof data.player!=="object"||!data.bag||typeof data.bag!=="object"||!Number.isFinite(Number(data.player.x))||!Number.isFinite(Number(data.player.y))) {
        throw new Error("Invalid save structure");
      }
      if(!confirm("با بازیابی این فایل، سیو فعلی جایگزین می‌شود. اگر هنوز از سیو فعلی نسخه پشتیبان نگرفته‌ای، اول خروجی بگیر. ادامه می‌دهی؟"))return;
      localStorage.setItem(SAVE_KEY,JSON.stringify(data));
      showToast("نسخه پشتیبان بازیابی شد؛ بازی در حال بارگذاری دوباره است…");
      setTimeout(()=>location.reload(),500);
    } catch(e) {
      console.warn("Backup import failed",e);
      showToast("فایل پشتیبان معتبر نیست یا بازیابی انجام نشد");
    } finally {$("importSaveFile").value="";}
  };
  reader.onerror=()=>{showToast("خواندن فایل ناموفق بود");$("importSaveFile").value="";};
  reader.readAsText(file);
}
function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 1700);
}
function xpNeeded() { return player.level * 50; }
function addXP(amount) {
  player.xp += amount;
  let leveled = false;
  while (player.xp >= xpNeeded()) {
    player.xp -= xpNeeded();
    player.level++;
    player.skillPoints++;
    leveled = true;
  }
  return leveled;
}
function updateUI() {
  $("health").textContent = (Number.isInteger(player.health) ? player.health : player.health.toFixed(1)) + "/" + player.maxHealth;
  if ($("energyText")) $("energyText").textContent = Math.ceil(player.energy) + "/" + player.maxEnergy;
  $("level").textContent = player.level;
  $("coins").textContent = player.coins;
  $("wood").textContent = bag.wood;
  $("stone").textContent = bag.stone;
  $("iron").textContent = bag.iron;
  if ($("armorStatus")) $("armorStatus").textContent = ["بدون زره","زره آهنی","زره کریستالی"][Math.max(0,Math.min(2,player.armorLevel||0))];
  $("crystal").textContent = bag.crystal || 0;
  $("potion").textContent = bag.potion || 0;
  if($("seeds"))$("seeds").textContent=Object.values(farmSeedStock).reduce((n,v)=>n+v,0)+(bag.seeds||0);
  if($("farmCrops"))$("farmCrops").textContent=Object.entries(FARM_CROPS).filter(([k])=>(bag[k]||0)>0).map(([k,c])=>c.icon+" "+bag[k]).join(" • ")||"هنوز محصولی برداشت نکردی";
  ["fiber","sand","marble","plank","brick","rope","nail","glass","cloth","marbleSlab","ironParts","templeFoundation","templeColumn","templeBeam","templeMosaic","templeBanner"].forEach(k=>{const el=$(k);if(el)el.textContent=bag[k]||0;});
  if ($("toolStatus")) $("toolStatus").textContent = "تبر " + toolLevelName("axe") + " • کلنگ " + toolLevelName("pickaxe") + " • بیل " + toolLevelName("shovel");
  $("xpText").textContent = player.xp + " / " + xpNeeded() + " XP";
  $("xpFill").style.width = Math.min(100, player.xp / xpNeeded() * 100) + "%";
  renderInventory();
  renderHotbar();
  updateUpgradeUI();
  updateQuestUI();
  if ($("npcQuestStatus")) updateNpcQuestUI();
  if ($("craftPanel")) updateCraftUI();

}
load();
if(caveMode&&Math.hypot(player.x-800,player.y-1080)<8){player.x=800;player.y=1015;}
makeWorld();
makeCave();
if(caveMode&&!mineMode){caveMode=false;player.x=caveReturn.x;player.y=caveReturn.y;}
const FOREST_BOAR_SPAWN_CANDIDATES = [
  [1480,690],[1760,1170],[2200,1240],[1280,1380],
  [2400,600],[900,1300],[2500,1400],[1600,1800],
  [1980,700],[1150,1450],[2320,1550]
];
function isSafeForestBoarSpawn(x,y,ignoreEnemy=null,minPlayerDistance=150,minBoarDistance=160) {
  return Math.hypot(x-playerHome.x,y-playerHome.y)>230 &&
    Math.hypot(x-samanHome.x,y-samanHome.y)>230 &&
    Math.hypot(x-forestNpc.x,y-forestNpc.y)>170 &&
    Math.hypot(x-2310,y-900)>190 &&
    Math.hypot(x-1800,y-1640)>190 &&
    Math.hypot(x-CHEST_POS.x,y-CHEST_POS.y)>150 &&
    Math.hypot(x-LIVESTOCK_PEN.x,y-LIVESTOCK_PEN.y)>190 &&
    Math.hypot(x-2525,y-1710)>180 &&
    Math.abs(x-2700)>140 &&
    Math.hypot(x-player.x,y-player.y)>=minPlayerDistance &&
    !resources.some(r=>Math.hypot(x-r.x,y-r.y)<58) &&
    !farmPlots.some(p=>Math.hypot(x-p.x,y-p.y)<100) &&
    !furnaces.some(f=>Math.hypot(x-f.x,y-f.y)<100) &&
    !enemies.some(e=>e!==ignoreEnemy&&e.alive&&Math.hypot(x-e.x,y-e.y)<minBoarDistance);
}
function findForestBoarRespawnPosition(enemy) {
  const candidates = [[enemy.spawnX,enemy.spawnY],...FOREST_BOAR_SPAWN_CANDIDATES];
  for(const [x,y] of candidates){
    if(isSafeForestBoarSpawn(x,y,enemy,150,160))return {x,y};
  }
  return null;
}
function makeEnemies() {
  // Stage 71 — deterministic forest encounters, clear of landmarks and saved farm objects.
  enemies = [];
  const addBoar = (x,y) => enemies.push({
    id:"forest-boar-"+enemies.length,kind:"forestBoar",
    x,y,spawnX:x,spawnY:y,hp:3,max:3,alive:true,respawnTimer:0,
    facing:player.x<x?-1:1,walking:false,hitFlashTimer:0,defeatTimer:0
  });
  for(const [x,y] of FOREST_BOAR_SPAWN_CANDIDATES){
    if(!isSafeForestBoarSpawn(x,y,null,220,300))continue;
    addBoar(x,y);
    if(enemies.length===3)break;
  }
  // Fallback for saved positions that overlap the preferred spawn candidates.
  if(enemies.length<3){
    for(const [x,y] of FOREST_BOAR_SPAWN_CANDIDATES){
      if(!isSafeForestBoarSpawn(x,y,null,150,300))continue;
      addBoar(x,y);
      if(enemies.length===3)break;
    }
  }
}
makeEnemies();
if(templeMode)createTempleEnemies();
function makeCave(){caveResources=[];caveChests=[];caveEnemies=[];}

function activeNodes(){return caveMode?caveResources.filter(r=>!caveHarvested.has(r.id)):resources.filter(r=>!harvested.has(r.id));}
function syncCameraToPlayer(){
 const mw=caveMode?CAVE.w:WORLD.w,mh=caveMode?CAVE.h:WORLD.h;
 camera.x=Math.max(0,Math.min(Math.max(0,mw-viewW),player.x-viewW/2));
 camera.y=Math.max(0,Math.min(Math.max(0,mh-viewH),player.y-viewH/2));
}
function resetCaveMotion(){
 move.x=0;move.y=0;moveTarget=null;playerMoving=false;playerActionTimer=0;playerActionType="";
 if(typeof keys!=="undefined"&&keys&&typeof keys.clear==="function")keys.clear();
}
/* ===== Stage 51-A — 110-floor mine =====
   Floors are generated on entry from a per-floor seed (nothing but progress is stored). The mine reuses the cave
   (caveMode stays true) for movement, combat, lighting and chunk-cached ground, but keeps its own state so the
   forest cave, its chests and its saved progress are never touched. Gameplay randomness elsewhere (rand()) is not used. */
const MINE_SPAWN={x:800,y:990},MINE_UP={x:800,y:1085},MINE_LIFT={x:620,y:1040},MINE_ENTRANCE={x:1800,y:1640};
const MINE_LADDER_BASE=.05,MINE_LADDER_STEP=.03;   // ladder chance per broken node = BASE + STEP*(breaks-1); guaranteed on the last node
// Ore table: node type -> bag key, amount per node, hit points, display data. Edit here to rebalance.
const MINE_ORES={
 copper:{bag:"copperOre",qty:2,hp:4,name:"سنگ معدن مس",icon:"🟠",c1:"#d9803f",c2:"#f2b678"},
 coal:{bag:"coal",qty:2,hp:4,name:"زغال‌سنگ",icon:"⚫",c1:"#17171b",c2:"#454552"},
 ironore:{bag:"ironOre",qty:1,hp:5,name:"سنگ معدن آهن",icon:"⚪",c1:"#b7a89c",c2:"#e6d9cc"},
 goldore:{bag:"goldOre",qty:1,hp:6,name:"سنگ معدن طلا",icon:"🟡",c1:"#f2c94c",c2:"#fff1a3",glint:true},
 steelore:{bag:"steelOre",qty:1,hp:8,name:"سنگ معدن فولاد",icon:"🔵",c1:"#7fb4e0",c2:"#dcebf8",glint:true},
 adamore:{bag:"adamantiteOre",qty:1,hp:10,name:"سنگ معدن آدمانتیوم",icon:"🟣",c1:"#b66cff",c2:"#e6c4ff",glint:true}
};
// Depth bands. stone/ores are [type,min,max] counts per floor. Floors 101-109 were not specified: treated as a richer adamantite band (assumption).
const MINE_BANDS=[
 {id:"copper",to:19,stone:[12,16],ores:[["copper",10,14],["coal",4,7]],pal:{stone:["#2b231f","#362c26","#42352c","#4f4034","#5e4c3d"],moss:["#3b3a24","#4b4a2c","#5c5b35"],glow:"#d9803f"}},
 {id:"iron",to:39,stone:[14,18],ores:[["ironore",3,5]],pal:{stone:["#22262b","#2c3137","#373d45","#434b54","#515a64"],moss:["#26393c","#2e474a","#385558"],glow:"#9fb3c2"}},
 {id:"gold",to:59,stone:[14,18],ores:[["goldore",2,4]],pal:{stone:["#2e2a1d","#3a3523","#47402b","#575032","#6a6039"],moss:["#4a4222","#5b5229","#6d6330"],glow:"#f2c94c"}},
 {id:"steel",to:79,stone:[14,18],ores:[["steelore",1,3]],pal:{stone:["#1d2630","#26313e","#303e4d","#3c4d5f","#4a5e73"],moss:["#22404f","#2a4f61","#325f74"],glow:"#7fb4e0"}},
 {id:"adamantite",to:99,stone:[14,18],ores:[["adamore",1,2]],pal:{stone:["#241f35","#2e2842","#393253","#463d66","#554a7a"],moss:["#3c2a58","#4a3470","#5a3f88"],glow:"#b66cff"}},
 {id:"abyss",to:109,stone:[14,18],ores:[["adamore",2,3]],pal:{stone:["#1c1830","#241f3c","#2d2749","#383157","#443c68"],moss:["#32244e","#3f2d62","#4d3677"],glow:"#9a5cf0"}}
];
const MINE_VAULT_PAL={stone:["#2a2820","#353227","#413d2f","#504a38","#615a43"],moss:["#4a4222","#5b5229","#6d6330"],glow:"#e8c15a"};
const MINE_KEY_PAL={stone:["#1e1b2a","#272336","#322d44","#3f3855","#4e4668"],moss:["#35284f","#43325f","#523d73"],glow:"#ffd86a"};
const MINE_SPECIAL_ORE={20:["copper",3,4],40:["ironore",2,2],60:["goldore",2,2],80:["steelore",1,1],100:["adamore",1,1]};
// Special floors (20,40,60,80,100) each hold 3 special chests. Every chest gives this reward; `items` is intentionally empty until the real rewards are decided.
const MINE_SPECIAL_REWARDS={20:{coins:40,xp:30,items:{}},40:{coins:80,xp:50,items:{}},60:{coins:140,xp:80,items:{}},80:{coins:220,xp:120,items:{}},100:{coins:350,xp:180,items:{}}};

function mineRng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function mineBandFor(f){for(const b of MINE_BANDS)if(f<=b.to)return b;return MINE_BANDS[MINE_BANDS.length-1];}
function mineLabel(){return "معدن • طبقه "+mineFloor+(mineData&&mineData.special?" • طبقه ویژه":mineData&&mineData.keyFloor?" • تالار کلید":"");}
function mineDropToast(type){const o=MINE_ORES[type];return o.qty+" "+o.name+" جمع کردی "+o.icon;}
function mineSolids(){const d=mineData;if(!d)return [];return d.chests.concat([d.up,d.lift,d.down,d.ladderSpot,d.pedestal].filter(Boolean));}

function normalizeMineDrops(list){
  if(!Array.isArray(list))return [];
  return list.filter(d=>d&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&["coin","stone","iron","crystal","potion"].includes(d.type))
    .slice(0,100).map(d=>({...d}));
}
function storeMineFloorLoot(){
  if(!mineMode||!mineData)return;
  const st=mineState[mineFloor]||(mineState[mineFloor]={b:0,c:[],k:0});
  st.d=normalizeMineDrops(lootDrops);
}
function buildMineFloor(f,opts){
  opts=opts||{};
  if(mineMode&&mineData)storeMineFloorLoot();
  f=Math.max(1,Math.min(MINE_FLOORS,Math.floor(Number(f))||1));
  mineFloor=f;mineMaxFloor=Math.max(mineMaxFloor,f);
  const st=mineState[f]||(mineState[f]={b:0,c:[],k:0});
  const rng=mineRng(f*2654435761+0x51A7);
  const special=f%20===0&&f<=100,keyFloor=f===MINE_FLOORS,band=mineBandFor(f);
  const pal=keyFloor?MINE_KEY_PAL:special?MINE_VAULT_PAL:band.pal;
  const placed=[{x:MINE_SPAWN.x,y:MINE_SPAWN.y,r:150},{x:MINE_UP.x,y:MINE_UP.y,r:90},{x:MINE_LIFT.x,y:MINE_LIFT.y,r:95}];
  const spot=r=>{let x=0,y=0;for(let t=0;t<60;t++){x=120+rng()*1360;y=130+rng()*930;if(placed.every(p=>Math.hypot(p.x-x,p.y-y)>=p.r+r))break;}x=Math.round(x);y=Math.round(y);placed.push({x,y,r});return {x,y};};
  const ri=(a,b)=>a+Math.floor(rng()*(b-a+1));
  const chests=[];let pedestal=null;
  if(special)[[560,340],[800,290],[1040,340]].forEach((p,i)=>{placed.push({x:p[0],y:p[1],r:80});chests.push({id:"sp"+i,x:p[0],y:p[1],opened:st.c.indexOf("sp"+i)>=0});});
  if(keyFloor){placed.push({x:800,y:330,r:110});pedestal={x:800,y:330,taken:!!(st.k||templeKeyOwned)};}
  const ladderSpot=f<MINE_FLOORS?spot(70):null;
  const plan=[["stone"].concat(special||keyFloor?[6,8]:band.stone)];
  if(special)plan.push(MINE_SPECIAL_ORE[f]);else if(keyFloor)plan.push(["adamore",2,2]);else {
    for(const o of band.ores){
      let qtyMult=1;
      if(activeMineLuckDay===worldDay&&activeMineLuck==="lucky")qtyMult=1.5;
      else if(activeMineLuckDay===worldDay&&activeMineLuck==="cursed")qtyMult=.55;
      const minQty=Math.max(0,Math.floor(o[1]*qtyMult));
      const maxQty=Math.max(0,Math.floor(o[2]*qtyMult));
      if(maxQty>0)plan.push([o[0],minQty,maxQty]);
    }
  }
  const nodes=[];let idx=0;
  for(const pl of plan){const n=ri(pl[1],pl[2]);for(let k=0;k<n;k++){const p=spot(44),hp=pl[0]==="stone"?4:MINE_ORES[pl[0]].hp;nodes.push({id:"mine:"+f+":"+idx,x:p.x,y:p.y,type:pl[0],hp:hp,max:hp});idx++;}}
  const dangerous=activeMineLuckDay===worldDay&&activeMineLuck==="dangerous";
  const mobHpMult=dangerous?1.5:1;
  const enemies=[],baseSlimes=f<=2?0:(special||keyFloor)?2:Math.min(5,1+Math.floor(f/15)),nSl=baseSlimes+(dangerous&&!special&&!keyFloor&&f>2?2:0),slHp=Math.ceil((3+Math.floor(f/25))*mobHpMult);
  for(let i=0;i<nSl;i++){let x=0,y=0;for(let t=0;t<30;t++){x=140+rng()*1320;y=150+rng()*880;if(Math.hypot(x-MINE_SPAWN.x,y-MINE_SPAWN.y)>280)break;}x=Math.round(x);y=Math.round(y);enemies.push({id:"mine-slime-"+i,kind:"slime",x:x,y:y,spawnX:x,spawnY:y,hp:slHp,max:slHp,alive:true,respawnTimer:0});}
  const addMineMob=(kind,i,hp)=>{let x=0,y=0;for(let t=0;t<35;t++){x=140+rng()*1320;y=150+rng()*880;if(Math.hypot(x-MINE_SPAWN.x,y-MINE_SPAWN.y)>300)break;}x=Math.round(x);y=Math.round(y);const scaledHp=Math.ceil(hp*mobHpMult);enemies.push({id:"mine-"+kind+"-"+i,kind,x,y,spawnX:x,spawnY:y,hp:scaledHp,max:scaledHp,alive:true,respawnTimer:0});};
  if(f>50){addMineMob("worm",0,7+Math.floor(f/25));if(f>80)addMineMob("fairy",0,6+Math.floor(f/25));}
  if(f>25&&!st.mimicAwake){const disguise=nodes.find(n=>n.type==="stone");if(disguise){disguise.isMimic=true;disguise.hp=99;disguise.max=99;}}
  if(st.mimicAwake)addMineMob("mimic",0,20+Math.floor(f/15));
  const shelves=[],ns=5+Math.floor(rng()*4);
  for(let i=0;i<ns;i++){let x=0,y=0;for(let t=0;t<20;t++){x=150+rng()*1300;y=170+rng()*860;if(Math.hypot(x-MINE_SPAWN.x,y-MINE_SPAWN.y)>240)break;}shelves.push([Math.round(x),Math.round(y)]);}
  const glows=[],ng=3+Math.floor(rng()*2);
  for(let i=0;i<ng;i++)glows.push([Math.round(140+rng()*1320),Math.round(150+rng()*880),Math.round(85+rng()*40)]);
  // arrival: from above = spawn beside the up ladder; from below = standing on the (revealed) down ladder
  let ax=MINE_SPAWN.x,ay=MINE_SPAWN.y;
  if(opts.arrive==="down"&&ladderSpot){if(!st.l)st.l=[ladderSpot.x,ladderSpot.y];ax=st.l[0];ay=st.l[1]+46;}
  const lift=(f===1||f%5===0)?{x:MINE_LIFT.x,y:MINE_LIFT.y}:null;
  caveResources=nodes;caveChests=[];caveEnemies=enemies;lootDrops=normalizeMineDrops(st.d);
  mineData={floor:f,band:band.id,special:special,keyFloor:keyFloor,up:{x:MINE_UP.x,y:MINE_UP.y},lift:lift,down:st.l?{x:st.l[0],y:st.l[1]}:null,ladderSpot:ladderSpot,chests:chests,pedestal:pedestal};
  caveSeed=f*13+7;CAVE_STONE_RGB=pal.stone.map(hexRGB);CAVE_MOSS_RGB=pal.moss.map(hexRGB);
  caveLayout={shelves:shelves,glows:glows,glowColor:pal.glow};CAVE_AMB.a=Math.min(.64,.5+f*.0013);
  releaseGroundCaches();cavePuddleCache.clear();
  if(opts.arrive!=="keep"){player.x=ax;player.y=ay;}
  moveTarget=null;resetCaveMotion();syncCameraToPlayer();
}
function resetMinePalette(){CAVE_STONE_RGB=CAVE_STONE_DEF;CAVE_MOSS_RGB=CAVE_MOSS_DEF;caveSeed=0;caveLayout={shelves:null,glows:null,glowColor:null};CAVE_AMB.a=.52;releaseGroundCaches();cavePuddleCache.clear();}

function mineFade(fn){
  if(mineBusy)return;
  mineBusy=true;moveTarget=null;$("townFade").classList.add("active");
  setTimeout(()=>{try{fn();}finally{$("townFade").classList.remove("active");mineBusy=false;}saveQuietly();updateUI();},240);
}
function enterMine(){
  if(templeMode||townMode||homeInterior||mineMode||mineBusy)return;
  mineFade(()=>{caveReturn={x:player.x,y:player.y};forestLootStash=lootDrops;lootDrops=[];mineMode=true;caveMode=true;buildMineFloor(1,{arrive:"up"});showToast("وارد معدن شدی ⛏️ • طبقه ۱");});
}
function leaveMine(){
  if(!mineMode)return;
  mineFade(()=>{storeMineFloorLoot();mineMode=false;caveMode=false;mineData=null;lootDrops=forestLootStash||[];forestLootStash=null;resetMinePalette();makeCave();player.x=caveReturn.x;player.y=caveReturn.y;resetCaveMotion();syncCameraToPlayer();showToast("از معدن به جنگل برگشتی 🌲");});
}
function mineGoto(target,arrive){
  if(!mineMode)return;
  mineFade(()=>{buildMineFloor(target,{arrive:arrive});showToast(mineLabel());});
}

// ---- ladder discovery: every broken node may reveal the ladder to the next floor, with a growing chance (and a guarantee on the last node)
function mineAfterBreak(node){
  if(!mineData||mineFloor>=MINE_FLOORS)return;
  const st=mineState[mineFloor];st.b=(st.b||0)+1;
  if(mineData.down)return;
  const remaining=caveResources.filter(r=>!caveHarvested.has(r.id)).length;
  const p=Math.min(1,MINE_LADDER_BASE+MINE_LADDER_STEP*(st.b-1));
  if(remaining===0||Math.random()<p){
    mineData.down={x:node.x,y:node.y};st.l=[node.x,node.y];
    spawnPickupFx(node.x,node.y-6,"iron");showToast("یه نردبان به طبقه‌ی بعد پیدا کردی! 🪜");
  }
}

// ---- interaction
function mineTap(wx,wy){
  if(!mineMode||!mineData||mineBusy)return false;
  const d=mineData,c=[];
  const add=(o,what,id,rad)=>{if(o&&Math.hypot(wx-o.x,wy-o.y)<rad)c.push({what:what,id:id,x:o.x,y:o.y});};
  add(d.up,"up",null,44);if(mineFloor<MINE_FLOORS)add(d.down,"down",null,44);add(d.lift,"lift",null,52);
  for(const ch of d.chests)if(!ch.opened)add(ch,"chest",ch.id,44);
  if(d.pedestal&&!d.pedestal.taken)add(d.pedestal,"key",null,50);
  if(!c.length)return false;
  setWorldTarget("mine",c[0].x,c[0].y,{what:c[0].what,id:c[0].id});return true;
}
function mineActivate(what,id){
  if(!mineMode||!mineData||mineBusy)return;
  if(what==="up"){if(mineFloor<=1)leaveMine();else mineGoto(mineFloor-1,"down");}
  else if(what==="down"){if(mineData.down&&mineFloor<MINE_FLOORS)mineGoto(mineFloor+1,"up");}
  else if(what==="lift")openElevatorPanel();
  else if(what==="chest")mineOpenChest(id);
  else if(what==="key")mineTakeKey();
}
function mineOpenChest(id){
  const c=mineData&&mineData.chests.find(v=>v.id===id);if(!c||c.opened)return;
  const rw=MINE_SPECIAL_REWARDS[mineFloor]||{coins:50,xp:30,items:{}},rewards=Object.entries(rw.items||{}).map(([key,amount])=>({key,amount}));
  if(rewards.length&&!bagCanAddBatch(rewards)){showToast("کوله‌پشتی پره! اول ظرفیتش رو ارتقا بده 🎒");return;}
  c.opened=true;mineState[mineFloor].c.push(id);
  for(const k of Object.keys(rw.items||{}))bag[k]=(bag[k]||0)+rw.items[k];
  player.coins+=rw.coins||0;const lv=addXP(rw.xp||0);
  spawnPickupFx(c.x,c.y-8,"coin");playGameSound("pickup");updateUI();saveQuietly();
  showToast("صندوق ویژه باز شد! +"+rw.coins+" سکه و "+rw.xp+" تجربه"+(lv?" • سطح جدید ⭐":""));
}
function mineTakeKey(){
  const p=mineData&&mineData.pedestal;if(!p||p.taken)return;
  p.taken=true;templeKeyOwned=true;mineState[mineFloor].k=1;
  const lv=addXP(100);spawnPickupFx(p.x,p.y-30,"crystal");playGameSound("pickup");updateUI();saveQuietly();
  showToast("کلید معبد باستانی رو پیدا کردی! 🗝️ (آیتم ویژه)"+(lv?" • سطح جدید ⭐":""));
}
function openElevatorPanel(){
  const list=$("elevatorList");list.innerHTML="";
  const stops=[1];for(let f=5;f<=Math.min(MINE_FLOORS,mineMaxFloor);f+=5)stops.push(f);
  $("elevatorInfo").textContent="عمیق‌ترین طبقه‌ای که رسیدی: "+mineMaxFloor+" • ایستگاه‌های باز: "+stops.length;
  stops.forEach(f=>{
    const b=document.createElement("button");b.type="button";
    b.textContent=(f===1?"🚪 طبقه ۱ (ورودی معدن)":"🛗 طبقه "+f)+(f===mineFloor?" • اینجایی":"");b.disabled=f===mineFloor;
    b.addEventListener("click",()=>{$("elevatorPanel").hidden=true;syncXpPanel();mineGoto(f,"up");});
    list.appendChild(b);
  });
  $("elevatorPanel").hidden=false;syncXpPanel();
}
$("elevatorClose").addEventListener("click",()=>{$("elevatorPanel").hidden=true;syncXpPanel();});
$("mineBtn").addEventListener("click",()=>{if(mineBtnAction)mineActivate(mineBtnAction.what,mineBtnAction.id);});
function updateMineButton(){
  const b=$("mineBtn");
  if(!mineMode||!mineData){b.hidden=true;mineBtnAction=null;return;}
  const clock=$("townClock");clock.hidden=false;clock.textContent="⛏️ طبقه "+mineFloor+" / "+MINE_FLOORS;
  if(mineBusy||document.querySelector(".panel:not([hidden])")){b.hidden=true;mineBtnAction=null;return;}
  const d=mineData;let best=null,bd=90;
  const chk=(o,what,label,id)=>{if(!o)return;const dist=Math.hypot(player.x-o.x,player.y-o.y);if(dist<bd){bd=dist;best={what:what,id:id,label:label};}};
  chk(d.up,"up",mineFloor<=1?"🚪 خروج به جنگل":"⬆️ نردبان به طبقه "+(mineFloor-1));
  if(mineFloor<MINE_FLOORS)chk(d.down,"down","⬇️ نردبان به طبقه "+(mineFloor+1));
  chk(d.lift,"lift","🛗 آسانسور معدن");
  for(const c of d.chests)if(!c.opened)chk(c,"chest","🧰 باز کردن صندوق ویژه",c.id);
  if(d.pedestal&&!d.pedestal.taken)chk(d.pedestal,"key","🗝️ برداشتن کلید معبد");
  mineBtnAction=best;b.hidden=!best;if(best)b.textContent=best.label;
}
function mineMapState(){
  const d=mineData,pts=[];
  if(d){
    pts.push({x:d.up.x,y:d.up.y,label:mineFloor<=1?"خروج":"نردبان بالا",color:"#d8c18c",kind:"exit"});
    if(d.down&&mineFloor<MINE_FLOORS)pts.push({x:d.down.x,y:d.down.y,label:"نردبان پایین",color:"#9fe0a8",kind:"exit"});
    if(d.lift)pts.push({x:d.lift.x,y:d.lift.y,label:"آسانسور",color:"#9fb8c6",kind:"exit"});
    for(const c of d.chests)pts.push({x:c.x,y:c.y,label:c.opened?"صندوق باز":"صندوق ویژه",color:c.opened?"#8f9b86":"#e6c477",kind:"treasure"});
    if(d.pedestal&&!d.pedestal.taken)pts.push({x:d.pedestal.x,y:d.pedestal.y,label:"کلید معبد",color:"#ffd86a",kind:"treasure"});
  }
  for(const e of caveEnemies)if(e.alive)pts.push({x:e.x,y:e.y,label:"موجود",color:"#ee7770",kind:"enemy"});
  return {key:"cave",title:mineLabel(),w:CAVE.w,h:CAVE.h,points:pts,legend:"🟡 تو • 🔴 دشمن • 🟨 صندوق • 🚪 نردبان و آسانسور"};
}
function mineLights(){
  const d=mineData;if(!d)return;
  pushLight(d.up.x-camera.x,d.up.y-camera.y-20,95,.65,0);
  if(d.lift)pushLight(d.lift.x-camera.x,d.lift.y-camera.y-30,115,.8,0);
  if(d.down&&mineFloor<MINE_FLOORS)pushLight(d.down.x-camera.x,d.down.y-camera.y,85,.7,1);
  for(const c of d.chests)if(!c.opened)pushLight(c.x-camera.x,c.y-camera.y,70,.7,0);
  if(d.pedestal&&!d.pedestal.taken)pushLight(d.pedestal.x-camera.x,d.pedestal.y-camera.y-24,130,.9,0);
  for(const r of caveResources){if(caveHarvested.has(r.id))continue;if(r.type==="adamore")pushLight(r.x-camera.x,r.y-camera.y-6,75,.55,1);else if(r.type==="goldore")pushLight(r.x-camera.x,r.y-camera.y-6,60,.45,0);}
}

// ---- saving: only progress is stored. Harvested mine nodes live in caveHarvested at runtime (ids "mine:floor:index") but are
//      written to the mine block, so the forest cave's own list stays exactly as before.
function forestCaveSaved(){const o=[];for(const id of caveHarvested){if(!(typeof id==="string"&&id.indexOf("mine:")===0))o.push(id);}return o;}
function mineSaveData(){
  storeMineFloorLoot();
  const st={};
  for(const f of Object.keys(mineState)){const s=mineState[f],o={b:s.b||0};if(s.l)o.l=s.l;if(s.c&&s.c.length)o.c=s.c;if(s.k)o.k=1;if(s.mimicAwake)o.mimicAwake=1;if(s.d&&s.d.length)o.d=normalizeMineDrops(s.d);st[f]=o;}
  for(const id of caveHarvested){if(typeof id==="string"&&id.indexOf("mine:")===0){const p=id.split(":"),f=Number(p[1]),i=Number(p[2]);const o=st[f]||(st[f]={b:0});(o.h||(o.h=[])).push(i);}}
  return {mf:mineMode?1:0,fl:mineFloor,mx:mineMaxFloor,st:st,key:templeKeyOwned?1:0};
}
function loadMineData(m){
  if(!m||typeof m!=="object")return;
  mineMaxFloor=Math.max(0,Math.min(MINE_FLOORS,Math.floor(Number(m.mx))||0));
  mineFloor=Math.max(1,Math.min(MINE_FLOORS,Math.floor(Number(m.fl))||1));
  templeKeyOwned=!!m.key;mineState={};
  if(m.st&&typeof m.st==="object")for(const k of Object.keys(m.st)){
    const f=Math.floor(Number(k));if(!(f>=1&&f<=MINE_FLOORS))continue;const s=m.st[k]||{};
    const o=mineState[f]={b:Math.max(0,Math.floor(Number(s.b))||0),c:Array.isArray(s.c)?s.c.filter(v=>typeof v==="string").slice(0,8):[],k:s.k?1:0,d:normalizeMineDrops(s.d),mimicAwake:!!s.mimicAwake};
    if(Array.isArray(s.l)&&Number.isFinite(s.l[0])&&Number.isFinite(s.l[1]))o.l=[s.l[0],s.l[1]];
    if(Array.isArray(s.h))for(const i of s.h){if(Number.isFinite(i))caveHarvested.add("mine:"+f+":"+i);}
  }
  if(mineMaxFloor<mineFloor)mineMaxFloor=mineFloor;
  if(m.mf){mineMode=true;caveMode=true;forestLootStash=lootDrops;lootDrops=[];}
}

// ---- drawing
function drawOreNode(r){
  drawRock(r);
  const o=MINE_ORES[r.type],cx=r.x-camera.x,cy=r.y-camera.y,s=(Math.abs(r.x*7+r.y*13))|0;
  const sp=[[-12,-8,5,4],[3,-14,6,4],[10,-3,5,5],[-6,2,6,4],[1,-5,4,3]];
  for(let i=0;i<sp.length;i++){const q=sp[i],j=((s>>i)&3)-1;ctx.fillStyle=o.c1;ctx.fillRect(cx+q[0]+j,cy+q[1],q[2],q[3]);ctx.fillStyle=o.c2;ctx.fillRect(cx+q[0]+j,cy+q[1],q[2]-2,1);}
  if(o.glint&&Math.sin(animTime*2.2+r.x*.05)>.82){ctx.fillStyle="#ffffff";ctx.fillRect(cx+(s%9)-4,cy-10,2,2);}
}
function mineLadderSprite(p,up,label){
  const x=p.x-camera.x,y=p.y-camera.y;if(x<-60||x>viewW+60||y<-100||y>viewH+60)return;
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(x,y+22,30,9,0,0,Math.PI*2);ctx.fill();
  if(!up){ctx.fillStyle="#0b0e10";ctx.fillRect(x-26,y-12,52,34);ctx.fillStyle="#1d2427";ctx.fillRect(x-26,y-12,52,5);}
  const top=up?y-58:y-12,len=up?82:32;
  ctx.fillStyle="#7c5a38";ctx.fillRect(x-14,top,5,len);ctx.fillRect(x+9,top,5,len);
  ctx.fillStyle="#b08455";for(let k=0;k<(up?6:3);k++)ctx.fillRect(x-14,top+6+k*13,28,4);
  ctx.fillStyle="#e9d9a8";ctx.font="bold 11px Tahoma";ctx.textAlign="center";ctx.fillText((up?"⬆ ":"⬇ ")+label,x,top-8);ctx.textAlign="start";
}
function mineLiftSprite(p){
  const x=p.x-camera.x,y=p.y-camera.y;if(x<-70||x>viewW+70||y<-100||y>viewH+60)return;
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(x,y+24,44,10,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#2b3238";ctx.fillRect(x-34,y+4,68,18);ctx.fillStyle="#56626b";ctx.fillRect(x-34,y+4,68,5);
  ctx.fillStyle="#7a8791";ctx.fillRect(x-32,y-52,6,58);ctx.fillRect(x+26,y-52,6,58);ctx.fillStyle="#4a555d";ctx.fillRect(x-36,y-58,72,9);
  ctx.fillStyle="#9aa7b0";for(let k=-2;k<=2;k++)ctx.fillRect(x+k*10-1,y-34,2,34);
  ctx.fillStyle="rgba(255,214,120,"+(.7+.3*Math.sin(animTime*5))+")";ctx.fillRect(x-4,y-49,8,8);
  ctx.fillStyle="#e9d9a8";ctx.font="bold 11px Tahoma";ctx.textAlign="center";ctx.fillText("آسانسور",x,y-66);ctx.textAlign="start";
}
function mineChestSprite(c){
  const x=c.x-camera.x,y=c.y-camera.y;if(x<-50||x>viewW+50||y<-50||y>viewH+50)return;
  ctx.fillStyle="rgba(0,0,0,.3)";ctx.fillRect(x-20,y+12,40,7);
  ctx.fillStyle=c.opened?"#4a3a2a":"#6d4a8a";ctx.fillRect(x-19,y-13,38,26);
  ctx.fillStyle=c.opened?"#6a5a46":"#e5b75b";ctx.fillRect(x-19,y-13,38,8);ctx.fillRect(x-3,y-13,6,26);
  if(!c.opened){ctx.fillStyle="rgba(255,226,140,"+(.25+.2*Math.sin(animTime*3))+")";ctx.fillRect(x-22,y-16,44,3);}
}
function minePedestalSprite(p){
  const x=p.x-camera.x,y=p.y-camera.y;if(x<-70||x>viewW+70||y<-120||y>viewH+60)return;
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(x,y+26,34,9,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#3a3548";ctx.fillRect(x-18,y-4,36,30);ctx.fillStyle="#5a5470";ctx.fillRect(x-22,y-10,44,9);ctx.fillStyle="#6f6888";ctx.fillRect(x-22,y-10,44,3);
  if(p.taken)return;
  const by=y-32+Math.sin(animTime*2.4)*4;
  ctx.fillStyle="rgba(255,216,106,.22)";ctx.beginPath();ctx.arc(x,by,22,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#f2c94c";ctx.fillRect(x-4,by-12,8,8);ctx.fillStyle="#9a7a1f";ctx.fillRect(x-2,by-10,4,4);ctx.fillStyle="#f2c94c";ctx.fillRect(x-1,by-4,3,18);ctx.fillRect(x+2,by+5,6,3);ctx.fillRect(x+2,by+10,5,3);
  ctx.fillStyle="#fff0c2";ctx.font="bold 11px Tahoma";ctx.textAlign="center";ctx.fillText("کلید معبد باستانی",x,y-62);ctx.textAlign="start";
}
function drawMineObjects(){
  const d=mineData;if(!d)return;
  mineLadderSprite(d.up,true,mineFloor<=1?"خروج":"بالا");
  if(d.down&&mineFloor<MINE_FLOORS)mineLadderSprite(d.down,false,"پایین");
  if(d.lift)mineLiftSprite(d.lift);
  for(const c of d.chests)mineChestSprite(c);
  if(d.pedestal)minePedestalSprite(d.pedestal);
}
function drawMineEntrance(){
  const x=MINE_ENTRANCE.x-camera.x,y=MINE_ENTRANCE.y-camera.y;
  if(x<-130||x>viewW+130||y<-130||y>viewH+130)return;
  ctx.fillStyle="rgba(0,0,0,.28)";ctx.beginPath();ctx.ellipse(x,y+36,86,20,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#3a3f3c";ctx.beginPath();ctx.moveTo(x-74,y+30);ctx.lineTo(x-68,y-20);ctx.lineTo(x-40,y-58);ctx.lineTo(x,y-70);ctx.lineTo(x+42,y-56);ctx.lineTo(x+70,y-18);ctx.lineTo(x+76,y+30);ctx.closePath();ctx.fill();
  ctx.fillStyle="#6b746d";ctx.beginPath();ctx.moveTo(x-62,y+24);ctx.lineTo(x-57,y-16);ctx.lineTo(x-32,y-48);ctx.lineTo(x,y-58);ctx.lineTo(x+34,y-46);ctx.lineTo(x+58,y-14);ctx.lineTo(x+63,y+24);ctx.closePath();ctx.fill();
  ctx.fillStyle="#0e1214";ctx.fillRect(x-30,y-28,60,54);ctx.fillRect(x-24,y-38,48,12);
  ctx.fillStyle="#8a5f36";ctx.fillRect(x-36,y-34,8,62);ctx.fillRect(x+28,y-34,8,62);ctx.fillRect(x-40,y-40,80,9);
  ctx.fillStyle="#b98a54";ctx.fillRect(x-36,y-34,3,62);ctx.fillRect(x-40,y-40,80,3);
  ctx.fillStyle="#59514a";ctx.fillRect(x-22,y+26,44,4);ctx.fillRect(x-22,y+33,44,4);
  ctx.fillStyle="#cdb37a";ctx.fillRect(x-4,y+20,8,3);
  ctx.fillStyle="#e8d29b";ctx.font="bold 13px Tahoma";ctx.textAlign="center";ctx.fillText("معدن • ۱۱۰ طبقه",x,y-84);ctx.textAlign="start";
}
const bridgeRecipes = [
 {name:"پایه‌های سنگی",cost:{brick:18,marbleSlab:3,ironParts:2},hint:"۱۸ آجر سنگی • ۳ تخته مرمر • ۲ قطعه آهنی"},
 {name:"عرشه چوبی و مهارها",cost:{plank:24,nail:10,rope:6},hint:"۲۴ تخته • ۱۰ میخ • ۶ طناب"},
 {name:"مهر باستانی معبد",cost:{crystal:3,glass:3,cloth:3,templeFoundation:1,templeColumn:1,templeBeam:1},hint:"۳ کریستال • ۳ شیشه • ۳ پارچه • ۱ پایه • ۱ ستون • ۱ تیر معبد"}
];
function bridgeCanBuild(stage){
 const recipe=bridgeRecipes[stage];return !!recipe&&Object.entries(recipe.cost).every(([k,v])=>(bag[k]||0)>=v);
}
function updateBridgeUI(){
 const title=$("bridgeStatus"),btn=$("bridgeBuildBtn"),detail=$("bridgeRecipe");
 if(bridgeStage>=3){title.textContent="پل باستانی بازسازی شد؛ راه معبد باز است!";detail.textContent="آن‌سوی رودخانه، جاده سنگی تا دروازه معبد ادامه دارد.";btn.hidden=true;return;}
 const r=bridgeRecipes[bridgeStage];
 title.textContent="مرحله "+(bridgeStage+1)+" از ۳: "+r.name;
 detail.textContent="نیازمندی‌ها: "+r.hint+"\nهمه‌ی مصالح را از منوی ساخت آماده کن.";
 btn.hidden=false;btn.disabled=!bridgeCanBuild(bridgeStage);
 btn.textContent=bridgeCanBuild(bridgeStage)?"ساخت این بخش از پل":"هنوز همه مصالح آماده نیست";
}
function openBridgePanel(){
 $("bridgePanel").hidden=false;updateBridgeUI();syncXpPanel();
}
function buildBridgeStage(){
 if(bridgeStage>=3)return;
 const r=bridgeRecipes[bridgeStage];
 if(!bridgeCanBuild(bridgeStage)){showToast("مصالح این مرحله هنوز کامل نیست");return;}
 Object.entries(r.cost).forEach(([k,v])=>bag[k]=(bag[k]||0)-v);
 bridgeStage++;updateUI();updateBridgeUI();saveQuietly();
 showToast(bridgeStage===3?"پل باستانی کامل شد! مسیر معبد باز شد 🏛️":"بخش تازه‌ای از پل ساخته شد! 🪵");
}


function templePuzzleCost(f){return [null,{templeMosaic:2,templeBanner:1},{templeMosaic:3,templeBanner:1},{templeMosaic:4,templeBanner:2},{templeMosaic:5,templeBanner:2},{templeMosaic:6,templeBanner:3}][f];}
const TEMPLE_RUNES=[null,[0,2,1],[1,0,2],[2,1,0],[1,2,0],[2,0,1]];
const TEMPLE_RUNE_NAMES=["ماه","خورشید","ستاره"];
const TEMPLE_RUNE_POINTS=[{x:760,y:820},{x:1040,y:930},{x:1320,y:820}];
function templeRuneClue(){return (TEMPLE_RUNES[templeFloor]||TEMPLE_RUNES[1]).map(i=>TEMPLE_RUNE_NAMES[i]).join(" ← ");}
function templeCanSolve(){return Object.entries(templePuzzleCost(templeFloor)).every(([k,v])=>(bag[k]||0)>=v);}
function createTempleEnemies(){
 templeEnemies=[];const f=templeFloor;
 [[650,370],[850,1030],[1220,360],[1510,1080]].forEach((p,i)=>{const hp=3+f*2;templeEnemies.push({id:"temple-sentinel-"+f+"-"+i,kind:"templeSentinel",x:p[0],y:p[1],spawnX:p[0],spawnY:p[1],hp,max:hp,alive:true,respawnTimer:0});});
 if(!templeBosses[f]){const hp=14+f*5;templeEnemies.push({id:"temple-warden-"+f,kind:"templeBoss",x:1660,y:750,spawnX:1660,spawnY:750,hp,max:hp,alive:true,respawnTimer:0});}
}
function templeTrapActive(trap){return Math.sin(animTime*1.45+trap.phase+templeFloor*.38)>.12;}
function templeDefeatPlayer(){
 const lost=Math.min(60,Math.floor(Math.max(0,player.coins)*.1));player.coins=Math.max(0,player.coins-lost);player.health=player.maxHealth;player.x=160;player.y=750;moveTarget=null;damageCooldown=1.2;templeTrapCooldown=1.2;updateUI();saveQuietly();showToast("در معبد از پا افتادی؛ "+lost+" سکه از دست رفت. پیشرفت طبقه حفظ شد.");
}
function openTemplePanel(){
 $("templePanel").hidden=false;
 $("templeStatus").textContent="پیشرفت: طبقه "+templeUnlocked+" از "+TEMPLE.floors+" باز شده است.";
 $("templeRuneHint").textContent="سرنخ تالار فعلی: "+templeRuneClue()+"؛ سه نقش را به همین ترتیب لمس کن.";
 $("templeEnterBtn").textContent=templeMode?"ادامه‌ی کاوش":"ورود به معبد";syncXpPanel();
}
function enterTemple(){
 if(bridgeStage<3){showToast("اول پل باستانی را کامل کن");return;}
 templeReturn={x:player.x,y:player.y};templeMode=true;caveMode=false;townMode=false;homeInterior=false;
 templeFloor=Math.min(templeFloor,templeUnlocked,TEMPLE.floors);player.x=160;player.y=750;createTempleEnemies();
 $("templePanel").hidden=true;showToast("به تالار نخست معبد خوش آمدی؛ مراقب نگهبان‌ها باش 🏛️");saveQuietly();syncXpPanel();
}
function leaveTemple(){
 templeMode=false;player.x=templeReturn.x;player.y=templeReturn.y;$("templePanel").hidden=true;
 showToast("از معبد خارج شدی؛ پیشرفتت ذخیره شد 🌲");saveQuietly();syncXpPanel();
}
function templeInteract(runeIndex=null){
 const exitD=Math.hypot(player.x-145,player.y-750),sealD=Math.hypot(player.x-1040,player.y-520),gateD=Math.hypot(player.x-2020,player.y-750);
 if(runeIndex==="secret"){
  if(!templeRuneSolved[templeFloor]){showToast("اتاقک هنوز قفل است؛ اول سه نقش را درست فعال کن.");return;}
  if(templeSecrets[templeFloor]){showToast("این صندوق باستانی قبلاً گشوده شده است.");return;}
  if(!bagCanAddBatch([{key:"crystal",amount:1+templeFloor},{key:"templeMosaic",amount:1}])){showToast("برای برداشتن گنج، کمی جای خالی در کوله‌پشتی باز کن 🎒");return;}
  templeSecrets[templeFloor]=true;const coins=30+templeFloor*15,crystals=1+templeFloor;player.coins+=coins;bag.crystal=(bag.crystal||0)+crystals;bag.templeMosaic=(bag.templeMosaic||0)+1;addXP(20+templeFloor*10);updateUI();saveQuietly();showToast("گنج پنهان طبقه "+templeFloor+"! +"+coins+" سکه، "+crystals+" کریستال و یک موزاییک ✨");return;
 }
 if(Number.isInteger(runeIndex)&&runeIndex>=0&&runeIndex<3){
  if(templeRuneSolved[templeFloor]){showToast("هر سه نقش این تالار روشن شده‌اند.");return;}
  const sequence=TEMPLE_RUNES[templeFloor]||TEMPLE_RUNES[1],progress=Math.max(0,Number(templeRuneProgress[templeFloor])||0);
  if(runeIndex===sequence[progress]){const next=progress+1;templeRuneProgress[templeFloor]=next;if(next>=sequence.length){templeRuneSolved[templeFloor]=true;player.coins+=15+templeFloor*5;addXP(20+templeFloor*5);updateUI();saveQuietly();showToast("معما حل شد! اتاقک مخفی باز شد؛ صندوق را پیدا کن 🗝️");}else{saveQuietly();showToast("نقش درست بود! "+next+" از ۳ ✨");}}
  else{templeRuneProgress[templeFloor]=0;saveQuietly();showToast("ترتیب اشتباه بود؛ سرنخ بالای تالار را دوباره بخوان.");}
  return;
 }
 if(exitD<115){leaveTemple();return;}
 if(sealD<125){
  if(!templeRuneSolved[templeFloor]&&!templePuzzleSolved[templeFloor]){showToast("اول معمای سه نقش را حل کن تا مهر مرکزی فعال شود.");return;}
  if(templePuzzleSolved[templeFloor]){showToast("مهر این طبقه قبلاً فعال شده.");return;}
  const cost=templePuzzleCost(templeFloor);
  if(!templeCanSolve()){showToast("موزاییک و پرچم کافی نداری؛ مواد لازم: "+Object.entries(cost).map(([k,v])=>(k==="templeMosaic"?"موزاییک ":"پرچم ")+v).join(" و "));return;}
  Object.entries(cost).forEach(([k,v])=>bag[k]-=v);templePuzzleSolved[templeFloor]=true;updateUI();saveQuietly();showToast("مهر باستانی روشن شد! ✨");return;
 }
 if(gateD<135){
  if(!templeBosses[templeFloor]){showToast("اول نگهبان این طبقه را شکست بده!");return;}
  if(!templePuzzleSolved[templeFloor]){showToast("اول مهر مرکزی را فعال کن.");return;}
  if(templeFloor===TEMPLE.floors){
   if(!bagCanAddBatch([{key:"crystal",amount:12},{key:"templeMosaic",amount:5}])){showToast("برای دریافت گنج نهایی، اول در کوله جا باز کن 🎒");return;}
   player.coins+=250;bag.crystal=(bag.crystal||0)+12;bag.templeMosaic=(bag.templeMosaic||0)+5;templeMode=false;player.x=templeReturn.x;player.y=templeReturn.y;updateUI();saveQuietly();showToast("راز معبد را کشف کردی! +۲۵۰ سکه و ۱۲ کریستال 🏆");return;
  }
  templeFloor++;templeUnlocked=Math.max(templeUnlocked,templeFloor);player.x=160;player.y=750;createTempleEnemies();saveQuietly();showToast("طبقه‌ی "+templeFloor+" از ۵ باز شد؛ ماجراجویی ادامه دارد…");return;
 }
 showToast("به محراب، نگهبان یا دروازه نزدیک‌تر شو.");
}
function drawTempleGround(){
 ctx.save();ctx.translate(-camera.x,-camera.y);
 const f=templeFloor,base=["#292b2b","#302b32","#26343a","#34302a","#252733"][f-1];ctx.fillStyle=base;ctx.fillRect(0,0,TEMPLE.w,TEMPLE.h);
 for(let y=0;y<TEMPLE.h;y+=64)for(let x=0;x<TEMPLE.w;x+=64){const h=terrainHash(x/64+f*17,y/64+f*31);ctx.fillStyle=h>.5?"rgba(190,166,119,.08)":"rgba(0,0,0,.12)";ctx.fillRect(x+3,y+3,58,58);if(h>.83){ctx.fillStyle="rgba(218,190,137,.16)";ctx.fillRect(x+12,y+14,18,3);ctx.fillRect(x+12,y+14,3,14);}}
 ctx.fillStyle="#15191c";ctx.fillRect(0,0,TEMPLE.w,54);ctx.fillRect(0,TEMPLE.h-54,TEMPLE.w,54);ctx.fillRect(0,0,54,TEMPLE.h);ctx.fillRect(TEMPLE.w-54,0,54,TEMPLE.h);
 ctx.fillStyle="#84785f";ctx.fillRect(60,60,TEMPLE.w-120,10);ctx.fillRect(60,TEMPLE.h-70,TEMPLE.w-120,10);
 ctx.fillStyle=f===5?"#4d2635":"#55432f";ctx.fillRect(770,220,470,1050);
 for(let i=0;i<10;i++){const x=250+(i%5)*420,y=i<5?210:1290;ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(x-30,y-18,60,48);ctx.fillStyle="#45494a";ctx.fillRect(x-25,y-90,50,170);ctx.fillStyle="#77766a";ctx.fillRect(x-19,y-84,38,150);ctx.fillStyle="#aaa184";ctx.fillRect(x-30,y-96,60,16);ctx.fillRect(x-30,y+62,60,18);}
 for(let i=0;i<18;i++){const x=180+(i*137)%1800,y=170+(i*223)%1120;ctx.fillStyle="#191d20";ctx.fillRect(x,y,24,12);ctx.fillStyle="#77736a";ctx.fillRect(x+3,y-4,14,8);}
 const px=1040,py=520;ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(px,py+30,105,42,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle=templePuzzleSolved[f]?"#71e6d5":"#b79b67";ctx.lineWidth=8;ctx.beginPath();ctx.arc(px,py,78,0,Math.PI*2);ctx.stroke();ctx.strokeStyle="#776348";ctx.lineWidth=3;
 for(let a=0;a<8;a++){const an=a*Math.PI/4;ctx.beginPath();ctx.moveTo(px+Math.cos(an)*28,py+Math.sin(an)*28);ctx.lineTo(px+Math.cos(an)*70,py+Math.sin(an)*70);ctx.stroke();}
 ctx.fillStyle=templePuzzleSolved[f]?"#76e9dc":"#b48b50";ctx.beginPath();ctx.arc(px,py,22,0,Math.PI*2);ctx.fill();
 const gx=2020;ctx.fillStyle="#171a1b";ctx.fillRect(gx-70,620,140,190);ctx.fillStyle="#8e8065";ctx.fillRect(gx-82,600,164,22);ctx.fillRect(gx-82,790,164,20);ctx.fillRect(gx-66,620,18,170);ctx.fillRect(gx+48,620,18,170);ctx.fillStyle=templeBosses[f]&&templePuzzleSolved[f]?"#77d9c6":"#403b34";ctx.fillRect(gx-34,660,68,130);
 ctx.fillStyle="#b59b6d";ctx.fillRect(91,620,108,18);ctx.fillRect(97,790,96,18);ctx.fillStyle="#25282a";ctx.fillRect(110,638,70,152);
 ctx.fillStyle="#e8d5a5";ctx.font="bold 24px Tahoma";ctx.textAlign="center";ctx.fillText("تالار "+f+" • از ۵",1100,115);ctx.font="bold 15px Tahoma";ctx.fillText("مهر باستانی",px,py-112);ctx.fillText("دروازه‌ی طبقه‌ی بعد",gx,585);ctx.textAlign="start";
 for(const [x,y] of [[360,520],[1710,520],[360,990],[1710,990]]){const g=ctx.createRadialGradient(x,y,3,x,y,105);g.addColorStop(0,"rgba(255,174,75,.24)");g.addColorStop(1,"rgba(255,174,75,0)");ctx.fillStyle=g;ctx.fillRect(x-110,y-110,220,220);ctx.fillStyle="#b47b42";ctx.fillRect(x-9,y-5,18,22);ctx.fillStyle="#ffd27b";ctx.fillRect(x-4,y-20,8,17);}
  const accents=["#7d9b72","#6ba9b6","#c49a58","#a76b87","#79d5ca"],accent=accents[f-1];
  if(f===1){for(let i=0;i<14;i++){const x=170+(i*113)%1840,y=150+(i*197)%1180;ctx.fillStyle="#526c4b";ctx.fillRect(x,y,26,7);ctx.fillRect(x+7,y-5,13,6);}}
  if(f===2){for(let i=0;i<7;i++){const x=180+i*285,y=390+(i%2)*410;ctx.fillStyle="rgba(73,157,174,.18)";ctx.fillRect(x,y,110,30);ctx.fillStyle="rgba(137,216,222,.28)";ctx.fillRect(x+18,y+7,64,4);}}
  if(f===3){for(let i=0;i<6;i++){const x=130+i*350;ctx.fillStyle="#4a3930";ctx.fillRect(x,150,58,150);ctx.fillRect(x,1190,58,150);ctx.fillStyle="#b58a55";for(let k=0;k<5;k++)ctx.fillRect(x+8,165+k*24,42,3);}}
  if(f===4){for(let i=0;i<5;i++){const x=300+i*390;ctx.fillStyle="#5c3445";ctx.fillRect(x,90,54,150);ctx.fillRect(x,1260,54,150);ctx.fillStyle="#c49a75";ctx.fillRect(x+23,90,7,150);}}
  if(f===5){ctx.strokeStyle="rgba(125,218,211,.24)";ctx.lineWidth=3;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(1040,750,170+i*75,0,Math.PI*2);ctx.stroke();}}
  for(let i=0;i<3;i++){const p=TEMPLE_RUNE_POINTS[i],x=p.x,y=p.y,lit=templeRuneSolved[f]||(Number(templeRuneProgress[f])||0)>TEMPLE_RUNES[f].indexOf(i);ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(x,y+20,42,15,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#343b3b";ctx.fillRect(x-27,y-26,54,48);ctx.fillStyle=lit?accent:"#82745e";ctx.fillRect(x-21,y-22,42,38);ctx.fillStyle=lit?"#e4f5d5":"#d7c69c";ctx.font="bold 18px Tahoma";ctx.textAlign="center";ctx.fillText(["☾","☼","✦"][i],x,y+4);ctx.font="bold 12px Tahoma";ctx.fillStyle="#e9dfc4";ctx.fillText(TEMPLE_RUNE_NAMES[i],x,y-42);}
  if(templeRuneSolved[f]&&!templeSecrets[f]){const x=1780,y=1080;ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(x,y+18,44,13,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#5a3825";ctx.fillRect(x-32,y-24,64,42);ctx.fillStyle="#b88b4c";ctx.fillRect(x-36,y-30,72,12);ctx.fillStyle="#e4c777";ctx.fillRect(x-5,y-25,10,28);ctx.fillStyle="#f4d98c";ctx.fillRect(x-8,y-39,16,9);ctx.fillStyle="#f1d18b";ctx.font="bold 12px Tahoma";ctx.fillText("گنج پنهان",x,y-48);}
  ctx.fillStyle="#e8d5a5";ctx.font="bold 13px Tahoma";ctx.textAlign="center";ctx.fillText("ترتیب نقش‌ها: "+templeRuneClue(),1100,145);ctx.textAlign="start";
 for(const trap of TEMPLE_TRAPS){const active=templeTrapActive(trap),x=trap.x,y=trap.y;ctx.fillStyle=active?"rgba(190,48,52,.23)":"rgba(190,145,76,.12)";ctx.beginPath();ctx.arc(x,y,trap.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle=active?"rgba(242,91,78,.85)":"rgba(205,177,118,.45)";ctx.lineWidth=active?5:3;ctx.setLineDash(active?[]:[9,8]);ctx.beginPath();ctx.arc(x,y,trap.r*.78,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=active?"#e77a68":"#c7a66b";ctx.font="bold 22px Tahoma";ctx.textAlign="center";ctx.fillText(active?"✹":"◇",x,y+8);}
 ctx.restore();
}
function drawTempleEnemy(e){
 const x=e.x-camera.x,y=e.y-camera.y,boss=e.kind==="templeBoss",ratio=e.hp/e.max,phase=ratio<=.34?3:ratio<=.68?2:1,sc=boss?(phase===3?1.9:1.7):1;ctx.save();ctx.translate(x,y);ctx.scale(sc,sc);
 ctx.fillStyle="rgba(0,0,0,.32)";ctx.beginPath();ctx.ellipse(0,18,27,9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=boss?(phase===3?"#9c3f53":phase===2?"#765080":"#5d3c68"):"#566b63";ctx.fillRect(-19,-30,38,43);ctx.fillStyle=boss?(phase===3?"#e06a65":phase===2?"#ad7ac0":"#9a6aa6"):"#8ba18a";ctx.fillRect(-15,-27,30,29);ctx.fillStyle="#d9c69a";ctx.fillRect(-23,-36,46,9);ctx.fillStyle="#f5c86c";ctx.fillRect(-9,-19,5,5);ctx.fillRect(4,-19,5,5);ctx.fillStyle="#33383b";ctx.fillRect(-13,8,10,15);ctx.fillRect(3,8,10,15);if(boss){ctx.fillStyle="#77e6dc";ctx.fillRect(-5,-10,10,11);}ctx.restore();
 if(boss){ctx.fillStyle="#17191c";ctx.fillRect(x-42,y-62,84,8);ctx.fillStyle="#d85f59";ctx.fillRect(x-41,y-61,82*Math.max(0,e.hp/e.max),6);ctx.fillStyle="#f1d7aa";ctx.font="bold 11px Tahoma";ctx.textAlign="center";ctx.fillText("فاز "+phase,x,y-70);}
}

function requiredToolForResource(node){return node.type==="tree"||node.type==="bush"?"axe":node.type==="sand"?"shovel":"pickaxe";}
function removeTilledFarmPlot(index){const plot=farmPlots[index];if(!plot||!(plot.state==="tilled"||plot.state==="empty")){showToast("فقط زمین خالی یا شخم‌خورده رو می‌تونی با کلنگ جمع کنی");return;}farmPlots.splice(index,1);farmPlots.forEach((p,i)=>p.id=i);selectedFarmPlot=farmPlots.length?Math.min(index,farmPlots.length-1):-1;updateFarmUI();saveQuietly();showToast("زمین شخم‌خورده جمع شد ⛏️");}
function chestUsed(){return Object.values(chestStorage).reduce((n,v)=>n+(Number(v)||0),0);}
function chestItemName(key){if(key.startsWith("seed:")){const crop=FARM_CROPS[key.slice(5)];return crop?"بذر "+crop.name:"بذر";}const crop=FARM_CROPS[key];return crop?crop.name:(INVENTORY_LABELS[key]||key);}
function chestItemIcon(key){if(key.startsWith("seed:"))return FARM_CROPS[key.slice(5)]?.icon||"🌱";const crop=FARM_CROPS[key];return crop?crop.icon:(INVENTORY_ICONS[key]||"📦");}
function openChestPanel(){if(caveMode||townMode||homeInterior||templeMode)return;$("chestPanel").hidden=false;updateChestUI();syncXpPanel();}
function updateChestUI(){const keys=[...new Set([...Object.keys(bag).filter(k=>k!=="seeds"),...Object.keys(farmSeedStock).map(k=>"seed:"+k),...Object.keys(chestStorage)])].filter(k=>(bag[k]||0)>0||(k.startsWith("seed:")?(farmSeedStock[k.slice(5)]||0)>0:false)||(chestStorage[k]||0)>0);$("chestSummary").textContent="ظرفیت صندوق: "+chestUsed()+" / "+CHEST_CAPACITY+" • فضای خالی: "+(CHEST_CAPACITY-chestUsed());$("chestItems").innerHTML=keys.map(k=>{const source=k.startsWith("seed:")?(farmSeedStock[k.slice(5)]||0):(bag[k]||0),stored=chestStorage[k]||0;return '<div class="chest-item"><span>'+chestItemIcon(k)+" "+chestItemName(k)+"<br><small>کوله: "+source+" • صندوق: "+stored+"</small></span><button type=\"button\" data-deposit=\""+k+"\" "+(source<1||chestUsed()>=CHEST_CAPACITY?"disabled":"")+">＋</button><button type=\"button\" data-withdraw=\""+k+"\" "+(stored<1?"disabled":"")+">−</button></div>";}).join("")||"<p>صندوق و کوله فعلاً خالی هستند.</p>";}
function moveChestItem(key,dir){const isSeed=key.startsWith("seed:"),item=isSeed?key.slice(5):key;if(dir>0){const available=isSeed?(farmSeedStock[item]||0):(bag[item]||0);if(available<1||chestUsed()>=CHEST_CAPACITY)return;if(isSeed)farmSeedStock[item]--;else bag[item]--;chestStorage[key]=(chestStorage[key]||0)+1;}else{if((chestStorage[key]||0)<1)return;if(!bagCanAdd(1,item,isSeed)){showToast("کوله جا نداره؛ اول چند وسیله رو داخل صندوق بذار");return;}chestStorage[key]--;if(isSeed)farmSeedStock[item]=(farmSeedStock[item]||0)+1;else bag[item]=(bag[item]||0)+1;}updateUI();updateChestUI();saveQuietly();}
function catchFish(){if(!fishingRodOwned||selectedTool!=="fishingRod"){showToast("اول چوب ماهیگیری رو انتخاب کن");return;}if(fishingCooldown>0){showToast("کمی صبر کن تا دوباره قلاب بندازی");return;}fishingCooldown=2.2;if(Math.random()<.16){showToast("این بار ماهی نگرفتی؛ دوباره امتحان کن 🎣");return;}const roll=Math.random(),type=roll<.52?"carp":roll<.86?"perch":"trout";if(!bagCanAdd(1,type)){showToast("کوله‌پشتی پره؛ اول وسایلت رو مرتب کن");return;}bag[type]=(bag[type]||0)+1;updateUI();saveQuietly();showToast(({carp:"کپور",perch:"ماهی سوف",trout:"قزل‌آلا"})[type]+" گرفتی! 🎣");}
function harvest(targetId=null) {
  if(templeMode){templeInteract();return;}
  triggerPlayerAction("gather",0.36);
  playGameSound("gather");
  if(caveMode){const chest=caveChests.find(c=>!c.opened&&(targetId?c.id===targetId:Math.hypot(player.x-c.x,player.y-c.y)<76));if(chest){if(!bagCanAdd(1,"crystal")){showToast("کوله‌پشتی پره! اول ظرفیتش رو ارتقا بده 🎒");return;}chest.opened=true;openedChests=caveChests.map(c=>c.opened);player.coins+=15;const leveled=addXP(25);bag.crystal=(bag.crystal||0)+1;progressNpcCrystal(1);updateUI();saveQuietly();showToast(leveled?"سطح جدید! یک امتیاز مهارت گرفتی ⭐":"صندوق گنج! +۱۵ سکه، ۲۵ تجربه و کریستال 💎");return;}}
  const dropIndex=lootDrops.findIndex(d=>targetId?d.id===targetId:Math.hypot(player.x-d.x,player.y-d.y)<62);
  if(dropIndex>=0){const preview=lootDrops[dropIndex];const dropKey={stone:"stone",iron:"iron",crystal:"crystal",potion:"potion"}[preview.type];if(preview.type!=="coin"&&!bagCanAdd(preview.qty,dropKey)){showToast("کوله‌پشتی پره! اول ظرفیتش رو ارتقا بده 🎒");return;}const drop=lootDrops.splice(dropIndex,1)[0];spawnPickupFx(drop.x,drop.y,drop.type);if(drop.type==="coin")player.coins+=drop.qty;else if(drop.type==="stone")bag.stone=(bag.stone||0)+drop.qty;else if(drop.type==="iron")bag.iron=(bag.iron||0)+drop.qty;else if(drop.type==="crystal"){bag.crystal=(bag.crystal||0)+drop.qty;progressNpcCrystal(drop.qty);}else if(drop.type==="potion")bag.potion=(bag.potion||0)+drop.qty;updateUI();saveQuietly();playGameSound("pickup");showToast(({coin:"🪙 سکه",stone:"🪨 سنگ",iron:"⛏️ آهن",crystal:"💎 کریستال",potion:"🧪 معجون"})[drop.type]+" ×"+drop.qty+" برداشتی!");return;}
  let nearest = null, best = 76;
  for (const r of activeNodes()) {
    if(targetId&&r.id!==targetId)continue;
    const d = Math.hypot(player.x - r.x, player.y - r.y);
    if (d < best) { best = d; nearest = r; }
  }
  if (!nearest) { if(!targetId)showToast("به منبع نزدیک‌تر شو"); return; }
  const toolType = requiredToolForResource(nearest);
  if(selectedTool!==toolType){showToast("برای "+(nearest.type==="tree"?"قطع درخت":nearest.type==="bush"?"جمع‌آوری الیاف":nearest.type==="sand"?"برداشتن شن":"استخراج سنگ و معدن")+" باید "+TOOL_INFO[toolType].label+" انتخاب کنی");moveTarget=null;return;}
  const damage=1+(toolLevels[toolType]||0);
  if(nearest.isMimic){
    if (!useEnergy(2)) { moveTarget=null; return; }
    const st=mineState[mineFloor]||(mineState[mineFloor]={b:0,c:[],k:0});
    st.mimicAwake=true; caveHarvested.add(nearest.id);
    const hp=20+Math.floor(mineFloor/15);
    caveEnemies.push({id:"mine-mimic-"+mineFloor,kind:"mimic",x:nearest.x,y:nearest.y,spawnX:nearest.x,spawnY:nearest.y,hp,max:hp,alive:true,respawnTimer:0});
    screenShake=12;spawnHitSpark(nearest.x,nearest.y);playGameSound("attack");showToast("این سنگ زنده بود! غول سنگی بیدار شد! 🪨");saveQuietly();return;
  }
  const amount=MINE_ORES[nearest.type]?MINE_ORES[nearest.type].qty:nearest.type==="tree"?3:(nearest.type==="stone"||nearest.type==="bush"||nearest.type==="sand")?2:1;
  const rewardKey=MINE_ORES[nearest.type]?.bag||({tree:"wood",stone:"stone",iron:"iron",crystal:"crystal",bush:"fiber",sand:"sand",marble:"marble"})[nearest.type];
  if(nearest.hp-damage<=0&&!bagCanAdd(amount,rewardKey)){showToast("کوله‌پشتی پره! برای ظرفیت بیشتر برو پیش آقای نادری 🎒");return;}
  if (!useEnergy(2)) { moveTarget=null; return; }
  nearest.hp -= damage;
  spawnGatherFx(nearest.type,nearest.x,nearest.y,nearest.hp<=0);
  if (nearest.hp <= 0) {
    (caveMode ? caveHarvested : harvested).add(nearest.id);
    if (nearest.type === "tree") { bag.wood += 3; quests.wood = Math.min(10, quests.wood + 3); progressDailyMission("wood",3); }
    if (nearest.type === "stone") bag.stone += 2;
    if (nearest.type === "iron") { bag.iron += 1; quests.iron = Math.min(5, quests.iron + 1); progressDailyMission("iron",1); }
    if (nearest.type === "crystal") { bag.crystal = (bag.crystal||0)+1; progressNpcCrystal(1); }
    if (nearest.type === "bush") bag.fiber = (bag.fiber||0) + 2;
    if (nearest.type === "sand") bag.sand = (bag.sand||0) + 2;
    if (nearest.type === "marble") bag.marble = (bag.marble||0) + 1;
    if (MINE_ORES[nearest.type]) bag[MINE_ORES[nearest.type].bag] = (bag[MINE_ORES[nearest.type].bag]||0) + MINE_ORES[nearest.type].qty;
    const leveled = addXP(10);
    if (leveled) showToast("سطح جدید! یک امتیاز مهارت گرفتی ⭐");
    else showToast(MINE_ORES[nearest.type] ? mineDropToast(nearest.type) : nearest.type === "tree" ? "۳ چوب جمع کردی 🪵" : nearest.type === "stone" ? "۲ سنگ جمع کردی 🪨" : nearest.type === "iron" ? "۱ آهن جمع کردی ⛏️" : nearest.type === "crystal" ? "۱ کریستال جمع کردی 💎" : nearest.type === "bush" ? "۲ الیاف جمع کردی 🧵" : nearest.type === "sand" ? "۲ شن جمع کردی 🏖️" : "۱ مرمر استخراج کردی ⬜");
    if(mineMode)mineAfterBreak(nearest);
    updateUI();
    saveQuietly();
    playGameSound("pickup");
  } else {
    showToast("در حال جمع‌آوری...");
  }
}
function attack(targetId=null) {
  if (attackCooldown > 0) return;
  triggerPlayerAction("attack",0.34);
  playGameSound("attack");
  attackCooldown = 0.32; attackFlash = 0.18;
  let target = null, best = 104;
  const targets = templeMode ? templeEnemies : caveMode ? caveEnemies : enemies;
  for (const e of targets) { if (!e.alive || (targetId&&e.id!==targetId)) continue; const d=Math.hypot(player.x-e.x,player.y-e.y); if(d<best){best=d;target=e;} }
  if (!target) { showToast("برای حمله به موجود نزدیک‌تر شو"); return; }
  if(target.hp-player.attackPower<=0&&target.kind==="templeBoss"&&!bagCanAddBatch([{key:"crystal",amount:2+templeFloor},{key:"templeMosaic",amount:1}])){showToast("برای غنیمت نگهبان معبد، اول در کوله جا باز کن 🎒");return;}
  if(target.hp-player.attackPower<=0&&target.kind==="guardian"&&!bagCanAdd(2,"crystal")){showToast("برای برداشتن کریستال نگهبان، اول در کوله جا باز کن 🎒");return;}
  if (!useEnergy(2)) return;
  const damage = player.attackPower+(restaurantBuffs.attack>0?1:0);
  target.hp -= damage;
  if(target.kind==="forestBoar"){
    if(target.hp<=0){
      target.hitFlashTimer=0;
      target.defeatTimer=FOREST_BOAR_DEFEAT_DURATION;
    }else{
      target.hitFlashTimer=0.16;
    }
  }
  spawnDamageText(target.x, target.y - 40, "-" + damage, "#ff6b6b");
  spawnHitSpark(target.x, target.y);
  screenShake = 8;
  const kbAngle = Math.atan2(target.y - player.y, target.x - player.x);
  target.x += Math.cos(kbAngle) * 12;
  target.y += Math.sin(kbAngle) * 12;
  if (target.hp <= 0) {
    target.alive=false;
    target.respawnTimer=target.kind==="guardian"?28:18;
    const roll=Math.random();
    if(target.kind==="templeBoss"){templeBosses[templeFloor]=true;player.coins+=25+templeFloor*10;bag.crystal=(bag.crystal||0)+2+templeFloor;bag.templeMosaic=(bag.templeMosaic||0)+1;progressNpcCrystal(2+templeFloor);addXP(35+templeFloor*10);updateUI();saveQuietly();showToast("نگهبان معبد شکست خورد! غنیمت کمیاب گرفتی 🏛️");}
    else if(target.kind==="templeSentinel"){addXP(10+templeFloor*2);if(Math.random()<.45&&bagCanAdd(1,"crystal"))bag.crystal=(bag.crystal||0)+1;updateUI();saveQuietly();showToast("نگهبان تالار شکست خورد!");}
    else if(target.kind==="guardian"){lootDrops.push({id:"drop-"+Date.now()+"-"+Math.random(),x:target.x+18,y:target.y+12,type:"crystal",qty:2,rarity:"rare"});player.coins+=10;bag.crystal=(bag.crystal||0)+2;progressNpcCrystal(2);const leveled=addXP(25);updateUI();saveQuietly();showToast(leveled?"نگهبان کریستالی شکست خورد! +۱۰ سکه و ۲ کریستال؛ سطح جدید ⭐":"نگهبان کریستالی شکست خورد! +۱۰ سکه، ۲ کریستال و ۲۵ تجربه 💎");}
    else if(target.kind==="forestBoar"){player.coins+=6;const leveled=addXP(12);if(roll<.22)lootDrops.push({id:"drop-"+Date.now()+"-"+Math.random(),x:target.x+14,y:target.y+10,type:"potion",qty:1,rarity:"uncommon"});updateUI();saveQuietly();showToast(leveled?"گراز جنگلی شکست خورد! +۶ سکه و سطح جدید ⭐":"گراز جنگلی شکست خورد! +۶ سکه و ۱۲ تجربه 🐗");}
    else {quests.slime=Math.min(3,quests.slime+1);const leveled=addXP(15);if(roll<0.38)lootDrops.push({id:"drop-"+Date.now()+"-"+Math.random(),x:target.x+12,y:target.y+10,type:"coin",qty:3+Math.floor(Math.random()*5),rarity:"common"});else if(roll<0.62)lootDrops.push({id:"drop-"+Date.now()+"-"+Math.random(),x:target.x+12,y:target.y+10,type:"stone",qty:1,rarity:"common"});else if(roll<0.82)lootDrops.push({id:"drop-"+Date.now()+"-"+Math.random(),x:target.x+12,y:target.y+10,type:"iron",qty:1,rarity:"uncommon"});else if(roll<0.94)lootDrops.push({id:"drop-"+Date.now()+"-"+Math.random(),x:target.x+12,y:target.y+10,type:"potion",qty:1,rarity:"rare"});else lootDrops.push({id:"drop-"+Date.now()+"-"+Math.random(),x:target.x+12,y:target.y+10,type:"crystal",qty:1,rarity:"rare"});updateUI();saveQuietly();showToast(leveled?"اسلایم غار شکست خورد! سطح جدید ⭐":"اسلایم غار شکست خورد! +۱۵ تجربه؛ شاید غنیمت انداخته باشد 💎");}
  } else showToast("ضربه زدی! ❤️ جان دشمن: "+target.hp);
}

function saveQuietly() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(createSaveData()));
  } catch (e) {}
}

const keys = new Set();
addEventListener("keydown", e => {
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
  if(["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].includes(e.key.toLowerCase()))moveTarget=null;
  keys.add(e.key.toLowerCase());
});
addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));

function updateHotbar(){
  document.querySelectorAll("#toolHotbar [data-tool]").forEach(btn=>{
    btn.classList.toggle("selected",btn.dataset.tool===selectedTool);
    btn.setAttribute("aria-pressed",btn.dataset.tool===selectedTool?"true":"false");
  });
}
function chooseTool(tool){
  if(!TOOL_INFO[tool])return;
  selectedTool=tool;updateHotbar();
  if(tool==="seeds"){
    const crop=FARM_CROPS[selectedCrop];
    showToast("بذر "+(crop?crop.name:"")+" انتخاب شد؛ روی زمین شخم‌خورده بزن 🌱");
  }else showToast(TOOL_INFO[tool].label+" انتخاب شد");
}

$("soundBtn").addEventListener("click",()=>{
  const next=!gameAudio.enabled;
  setGameSound(next);
});
try{if(localStorage.getItem("pixelIsland_sound_enabled")==="1")$("soundBtn").textContent="🔈 برای فعال‌سازی صدا لمس کن";}catch(e){}

$("toolHotbar").addEventListener("click",e=>{
 const btn=e.target.closest("button");if(!btn)return;
 if(btn.dataset.tool){chooseTool(btn.dataset.tool);return;}
 const id=btn.dataset.hotItem;if(!id)return;
 if(id==="bag:potion"){usePotion();return;}
 if(id.startsWith("seed:")){selectedCrop=id.slice(5);chooseTool("seeds");return;}
 inventorySelected=id;renderInventory();renderHotbar();
 const item=inventoryItems().find(v=>v.id===id);if(item)showToast(item.name+" انتخاب شد");

});
$("inventoryGrid").addEventListener("click",e=>{
 const discard=e.target.closest("[data-discard]");if(discard){e.stopPropagation();discardInventoryItem(discard.dataset.discard);return;}
 const equip=e.target.closest("[data-equip]");
 if(equip){chooseTool(equip.dataset.equip);inventorySelected=null;renderInventory();return;}
 const card=e.target.closest("[data-item]");if(!card)return;
 const id=card.dataset.item;
 if(!inventorySelected){inventorySelected=id;renderInventory();return;}
 if(inventorySelected===id){inventorySelected=null;renderInventory();return;}
 swapInventoryItems(inventorySelected,id);
});

let inventoryDragId=null;
$("inventoryGrid").addEventListener("dragstart",e=>{const card=e.target.closest("[data-item]");if(!card)return;inventoryDragId=card.dataset.item;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",inventoryDragId);});
$("inventoryGrid").addEventListener("dragover",e=>{if(e.target.closest("[data-item]"))e.preventDefault();});
$("inventoryGrid").addEventListener("drop",e=>{const card=e.target.closest("[data-item]");if(!card)return;e.preventDefault();const from=inventoryDragId||e.dataTransfer.getData("text/plain");swapInventoryItems(from,card.dataset.item);inventoryDragId=null;});
$("inventoryGrid").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-item]")){e.preventDefault();e.target.click();}});
function setWorldTarget(type,x,y,extra={}){
  moveTarget={type,x,y,...extra};interactionTimer=0;
}
function nearestPondAt(x,y){const size=GROUND_CHUNK_TILES*WORLD.tile,cx=Math.floor(x/size),cy=Math.floor(y/size);for(let yy=cy-1;yy<=cy+1;yy++)for(let xx=cx-1;xx<=cx+1;xx++){const p=forestPondForChunk(xx,yy);if(p&&((x-p.x)/(p.rx*.9))**2+((y-p.y)/(p.ry*.9))**2<1)return p;}return null;}
function canvasWorldTap(e){
  if(document.querySelector(".panel:not([hidden])"))return;
  e.preventDefault();
  const wx=e.clientX+camera.x,wy=e.clientY+camera.y;
  if(!caveMode&&!townMode&&!templeMode&&!homeInterior){const f=furnaces.find(v=>Math.hypot(wx-v.x,wy-v.y)<42);if(f){setWorldTarget("furnace",f.x,f.y,{id:f.id});return;}if(inventorySelected==="bag:furnaceItem"){placeFurnace(wx,wy);return;}}
  if(restaurantMode){if(Math.hypot(wx-450,wy-610)<82){leaveRestaurant();return;}if(Math.hypot(wx-450,wy-245)<82){openRestaurantUI();return;}setWorldTarget("ground",wx,wy);return;}
  if(shopInteriorMode){
    const wx=e.clientX+camera.x,wy=e.clientY+camera.y;
    if(Math.hypot(wx-320,wy-448)<88){exitShopInterior();return;}
    if(Math.hypot(wx-320,wy-166)<88){
      if(shopInteriorType==="naderi"){townNpcIndex=townPeople.findIndex(p=>p.id==="naderi");openTownShop();}
      else{townNpcIndex=townPeople.findIndex(p=>p.id==="rezaei");$("carpenterPanel").hidden=false;updateCarpenterUI();syncXpPanel();}
      return;
    }
    setWorldTarget("ground",wx,wy);return;
  }
  if(homeInterior){
    const L=getHomeInteriorLayout(),px=e.clientX,py=e.clientY;
    const inside=(r,pad=0)=>px>=r.x-pad&&px<=r.x+r.w+pad&&py>=r.y-pad&&py<=r.y+r.h+pad;
    if(px>=L.door.x-8*L.scale&&px<=L.door.x+L.door.w+8*L.scale&&py>=L.door.y-42*L.scale-8&&py<=L.door.y+22*L.scale+8){handleHomeButton();return;}
    if(inside(L.bed,8)){sleepInBed();return;}
    if(inside(L.tv,8)){toggleTV();return;}
    if(inside(L.fire,8)){toggleHouseHeater();return;}
    return;
  }
  if(townMode&&Math.hypot(wx-700,wy-1360)<82){const hour=worldClock/60;if(hour>=18&&hour<24)enterRestaurant();else showToast("رستوران صالح از ساعت ۱۸ تا ۲۴ باز است ⏰");return;}
  if(townMode&&Math.hypot(wx-1200,wy-1650)<90){transitionTown(false);return;}
  // Direct door taps enter the matching walk-in shop/workshop interior.
  if(townMode&&Math.hypot(wx-1850,wy-570)<72){enterShopInterior("naderi");return;}
  if(townMode&&Math.hypot(wx-1850,wy-920)<72){enterShopInterior("rezaei");return;}
  if(mineMode&&mineTap(wx,wy))return;
  if(!templeMode&&!townMode&&!caveMode&&!homeInterior){
    if(Math.hypot(wx-MINE_ENTRANCE.x,wy-MINE_ENTRANCE.y)<88){enterMine();return;}
    if(Math.hypot(wx-2310,wy-900)<92){transitionTown(true);return;}
    if(Math.hypot(wx-CHEST_POS.x,wy-CHEST_POS.y)<52){openChestPanel();return;}
    if(Math.hypot(wx-playerHome.x,wy-playerHome.y)<92){if(homeLevel>0)enterPlayerHome();else openHomePanel();return;}
    if(Math.hypot(wx-LIVESTOCK_PEN.x,wy-LIVESTOCK_PEN.y)<112){openLivestockPanel();return;}
  }
  const near=(items,radius,fn)=>items.find(o=>Math.hypot(wx-o.x,wy-o.y)<radius&&(!fn||fn(o)));
  if(templeMode){
    const enemy=near(templeEnemies,48,o=>o.alive);
    if(enemy){setWorldTarget("enemy",enemy.x,enemy.y,{id:enemy.id});return;}
    if(templeRuneSolved[templeFloor]&&!templeSecrets[templeFloor]&&Math.hypot(wx-1780,wy-1080)<62){setWorldTarget("temple",1780,1080,{rune:"secret"});return;}
    const rune=near(TEMPLE_RUNE_POINTS,62);
    if(rune){setWorldTarget("temple",rune.x,rune.y,{rune:TEMPLE_RUNE_POINTS.indexOf(rune)});return;}
    setWorldTarget("temple",wx,wy);return;
  }
  const townPerson=townMode?near(townPeople,46):null;
  if(townPerson){setWorldTarget("townNpc",townPerson.x,townPerson.y,{id:townPerson.id});return;}
  if(!townMode&&!caveMode&&!homeInterior){
    const saman=near([forestNpc],52);
    if(saman){setWorldTarget("forestNpc",saman.x,saman.y);return;}
  }
  const enemiesHere=caveMode?caveEnemies:enemies;
  const enemy=near(enemiesHere,48,o=>o.alive);
  if(enemy){setWorldTarget("enemy",enemy.x,enemy.y,{id:enemy.id});return;}
  const drop=near(lootDrops,34);
  if(drop){setWorldTarget("loot",drop.x,drop.y,{id:drop.id});return;}
  if(caveMode){
    const chest=near(caveChests,40,o=>!o.opened);
    if(chest){setWorldTarget("chest",chest.x,chest.y,{id:chest.id});return;}
  }
  if(caveMode){const node=near(activeNodes(),48);if(node){setWorldTarget("resource",node.x,node.y,{id:node.id});return;}}
  if(!caveMode&&!townMode&&!homeInterior){    if(selectedTool==="fishingRod"){const pond=nearestPondAt(wx,wy);if(pond){setWorldTarget("fish",pond.x,pond.y);return;}showToast("برای ماهیگیری روی آب یک برکه بزن 🎣");return;}
    if(selectedTool==="watering"){const pond=nearestPondAt(wx,wy);if(pond){setWorldTarget("waterRefill",pond.x,pond.y);return;}}
    const node=near(activeNodes(),48);
    if(node){setWorldTarget("resource",node.x,node.y,{id:node.id});return;}
    const plot=near(farmPlots,38);
    if(plot){
      selectedFarmPlot=farmPlots.indexOf(plot);
      if(selectedTool==="watering")setWorldTarget("farmWater",plot.x,plot.y,{id:plot.id});
      else if(selectedTool==="seeds")setWorldTarget("farmPlant",plot.x,plot.y,{id:plot.id});
      else if(selectedTool==="pickaxe"&&(plot.state==="tilled"||plot.state==="empty"))setWorldTarget("farmRemove",plot.x,plot.y,{id:plot.id});
      else if(plot.state==="growing"&&plot.crop){
        const crop=FARM_CROPS[plot.crop],goal=plot.harvests>0&&crop.regrow?crop.regrow:crop.days;
        if(plot.growth>=goal)setWorldTarget("farmHarvest",plot.x,plot.y,{id:plot.id});
        else if(selectedTool==="shovel")setWorldTarget("farmTill",plot.x,plot.y,{id:plot.id});
        else setWorldTarget("ground",wx,wy);
      }else if(selectedTool==="shovel")setWorldTarget("farmTill",plot.x,plot.y,{id:plot.id});
      else if(selectedTool==="pickaxe"&&(plot.state==="tilled"||plot.state==="empty"))setWorldTarget("farmRemove",plot.x,plot.y,{id:plot.id});
      else setWorldTarget("ground",wx,wy);
      return;
    }
    if(selectedTool==="shovel"){setWorldTarget("farmTill",wx,wy);return;}
    if(selectedTool==="watering"||selectedTool==="seeds"){showToast("روی یکی از زمین‌های مزرعه بزن 🌱");return;}
  }
  setWorldTarget("ground",wx,wy);
}
canvas.addEventListener("pointerdown",canvasWorldTap);
function tickWorldInteraction(dt){
  if(!moveTarget)return;
  const t=moveTarget;
  if(t.type==="enemy"){
    const live=(templeMode?templeEnemies:caveMode?caveEnemies:enemies).find(e=>e.id===t.id&&e.alive);
    if(live){t.x=live.x;t.y=live.y;}
  }else if(t.type==="townNpc"){
    const person=townPeople.find(p=>p.id===t.id);
    if(person){t.x=person.x;t.y=person.y;}
  }else if(t.type==="forestNpc"){t.x=forestNpc.x;t.y=forestNpc.y;}
  const d=Math.hypot(player.x-t.x,player.y-t.y);
  const stops={resource:58,enemy:76,townNpc:38,forestNpc:42,loot:34,chest:42,fish:22,waterRefill:22,farmWater:32,farmPlant:32,farmHarvest:32,farmTill:8,ground:9,temple:12,furnace:48,mine:50};
  if(d>(stops[t.type]??10))return;
  playerMoving=false;
  if(t.type==="ground"){moveTarget=null;return;}
  if(t.type==="resource"){
    const node=activeNodes().find(r=>r.id===t.id);
    if(!node){moveTarget=null;return;}
    if(interactionTimer<=0){
      const amount=MINE_ORES[node.type]?MINE_ORES[node.type].qty:node.type==="tree"?3:(node.type==="stone"||node.type==="bush"||node.type==="sand")?2:1;
      const rewardKey=MINE_ORES[node.type]?.bag||({tree:"wood",stone:"stone",iron:"iron",crystal:"crystal",bush:"fiber",sand:"sand",marble:"marble"})[node.type];
      if(!bagCanAdd(amount,rewardKey)){showToast("کوله‌پشتی پره؛ اول ظرفیتش رو بیشتر کن 🎒");moveTarget=null;return;}
      harvest(t.id);interactionTimer=.48;
    }
    if(!activeNodes().some(r=>r.id===t.id))moveTarget=null;
  }else if(t.type==="enemy"){
    const target=(templeMode?templeEnemies:caveMode?caveEnemies:enemies).find(e=>e.id===t.id&&e.alive);
    if(!target){moveTarget=null;return;}
    if(interactionTimer<=0){attack(t.id);interactionTimer=.12;}
  }else if(t.type==="mine"){mineActivate(t.what,t.id);moveTarget=null;
  }else if(t.type==="loot"||t.type==="chest"){
    harvest(t.id);moveTarget=null;
  }else if(t.type==="forestNpc"){
    openNpcDialogue();moveTarget=null;
  }else if(t.type==="townNpc"){
    const idx=townPeople.findIndex(p=>p.id===t.id);
    if(idx>=0){townNpcIndex=idx;openTownNpc();}
    moveTarget=null;
  }else if(t.type==="waterRefill"){refillWateringCan();moveTarget=null;}
   else if(t.type==="farmWater"){farmWater();moveTarget=null;}
  else if(t.type==="farmPlant"){farmPlant();moveTarget=null;}
  else if(t.type==="farmHarvest"){farmHarvest();moveTarget=null;}
  else if(t.type==="farmTill"){farmTill(t.x,t.y);moveTarget=null;}
  else if(t.type==="farmRemove"){removeTilledFarmPlot(farmPlots.findIndex(p=>p.id===t.id));moveTarget=null;}
  else if(t.type==="fish"){catchFish();moveTarget=null;}
  else if(t.type==="furnace"){const f=furnaces.find(v=>v.id===t.id);if(f)interactFurnace(f);moveTarget=null;}
  else if(t.type==="temple"){templeInteract(t.rune??null);moveTarget=null;}
}

$("farmBtn").addEventListener("click",openFarmPanel);$("farmClose").addEventListener("click",()=>{$("farmPanel").hidden=true;syncXpPanel();});$("farmPlotsGrid").addEventListener("click",e=>{const b=e.target.closest("[data-plot]");if(!b)return;selectedFarmPlot=Number(b.dataset.plot);updateFarmUI();});
$("farmTill").addEventListener("click",farmTill);$("farmPlant").addEventListener("click",farmPlant);$("farmWater").addEventListener("click",farmWater);$("farmHarvest").addEventListener("click",farmHarvest);
$("farmCrop").addEventListener("change",e=>{selectedCrop=e.target.value;updateFarmUI();});$("sellCrops").addEventListener("click",sellFarmCrops);$("sellFish").addEventListener("click",sellFish);
$("openLivestock").addEventListener("click",openLivestockPanel);$("closeLivestock").addEventListener("click",()=>{$("livestockPanel").hidden=true;syncXpPanel();});$("buyChicken").addEventListener("click",()=>buyLivestock("chicken"));$("buyCow").addEventListener("click",()=>buyLivestock("cow"));$("feedChicken").addEventListener("click",()=>feedLivestock("chicken"));$("feedCow").addEventListener("click",()=>feedLivestock("cow"));$("collectEggs").addEventListener("click",()=>collectAnimalProduct("egg"));$("collectMilk").addEventListener("click",()=>collectAnimalProduct("milk"));$("sellAnimalProducts").addEventListener("click",sellAnimalProducts);
$("npcBtn").addEventListener("click", openNpcDialogue);
$("shopInteriorExitBtn").addEventListener("click",exitShopInterior);$("townBtn").addEventListener("click",()=>transitionTown(true));$("townExitBtn").addEventListener("click",()=>transitionTown(false));$("shopInteriorEnterBtn").addEventListener("click",()=>{const p=townPeople.find(p=>Math.hypot(player.x-p.x,player.y-p.y)<115&&(p.id==="naderi"||p.id==="rezaei"));if(p)enterShopInterior(p.id);});$("townNpcBtn").addEventListener("click",openTownNpc);$("townNpcTalk").addEventListener("click",nextTownDialogue);$("townNpcShop").addEventListener("click",openTownShop);$("carpenterClose").addEventListener("click",()=>{$("carpenterPanel").hidden=true;syncXpPanel();});$("carpenterBuild").addEventListener("click",carpenterBuild);$("carpenterUpgrade").addEventListener("click",carpenterUpgrade);$("furnitureBed").addEventListener("click",()=>buildFurniture("bed"));$("furnitureTable").addEventListener("click",()=>buildFurniture("table"));$("furnitureChair").addEventListener("click",()=>buildFurniture("chair"));$("backpackUpgrade").addEventListener("click",upgradeBackpack);$("townNpcClose").addEventListener("click",()=>{$("townNpcPanel").hidden=true;syncXpPanel();});$("townShopClose").addEventListener("click",()=>{$("townShopPanel").hidden=true;syncXpPanel();});$("buyBread").addEventListener("click",()=>buyTownItem("bread"));$("buySeeds").addEventListener("click",()=>buyCropSeed(selectedCrop,Number($("shopQtySlider").value)||1));$("shopQtySlider").addEventListener("input",updateSeedQuantityUI);$("seedShopList").addEventListener("click",e=>{const b=e.target.closest("[data-seed]");if(!b)return;selectedCrop=b.dataset.seed;updateTownShop();});$("buyApple").addEventListener("click",()=>buyTownItem("apple"));
$("eatBread").addEventListener("click",()=>consumeTownFood("bread"));
$("eatApple").addEventListener("click",()=>consumeTownFood("apple"));
$("npcNext").addEventListener("click", advanceNpcDialogue);
 $("npcAskStart").addEventListener("click",()=>askSaman("start"));
 $("npcAskCave").addEventListener("click",()=>askSaman("cave"));
 $("npcAskGear").addEventListener("click",()=>askSaman("gear"));
 $("npcAskWorld").addEventListener("click",()=>askSaman("world"));
$("npcQuestAccept").addEventListener("click", acceptNpcQuest);
$("npcQuestClaim").addEventListener("click", claimNpcQuest);
$("homeBtn").addEventListener("click", handleHomeButton);
$("homeClose").addEventListener("click", () => { $("homePanel").hidden = true; syncXpPanel(); });
$("buildHome").addEventListener("click", buildPlayerHome);
$("enterHome").addEventListener("click", enterPlayerHome);
$("upgradeHome").addEventListener("click", upgradePlayerHome);
$("npcClose").addEventListener("click", () => { $("npcPanel").hidden = true; syncXpPanel(); });
$("saveBtn").addEventListener("click", save);
$("backupBtn").addEventListener("click",()=>{$("backupPanel").hidden=false;syncXpPanel();});
$("closeBackup").addEventListener("click",()=>{$("backupPanel").hidden=true;syncXpPanel();});
$("exportSaveBtn").addEventListener("click",exportSaveBackup);
$("importSaveBtn").addEventListener("click",()=>$("importSaveFile").click());
$("importSaveFile").addEventListener("change",e=>importSaveBackup(e.target.files&&e.target.files[0]));

$("bagBtn").addEventListener("click", () => { $("inventory").hidden = false; updateUI(); syncXpPanel(); });
$("closeBag").addEventListener("click", () => { $("inventory").hidden = true; syncXpPanel(); });

$("bridgeBtn").addEventListener("click",()=>{if(bridgeStage>=3)openTemplePanel();else openBridgePanel();});
$("templeEnterBtn").addEventListener("click",enterTemple);
$("templeClose").addEventListener("click",()=>{$("templePanel").hidden=true;syncXpPanel();});
$("bridgeBuildBtn").addEventListener("click",buildBridgeStage);
$("bridgeClose").addEventListener("click",()=>{$("bridgePanel").hidden=true;syncXpPanel();});
$("craftBtn").addEventListener("click", () => { $("craftPanel").hidden = false; updateCraftUI(); syncXpPanel(); });
$("closeCraft").addEventListener("click", () => { $("craftPanel").hidden = true; syncXpPanel(); });
$("craftSword").addEventListener("click", () => craft("sword"));
$("craftBoots").addEventListener("click", () => craft("boots"));
$("craftPotion").addEventListener("click", () => craft("potion"));
  $("craftIronArmor").addEventListener("click", () => craft("ironArmor"));
  $("craftCrystalArmor").addEventListener("click", () => craft("crystalArmor"));
$("craftFurnace").addEventListener("click",craftFurnace);
$("make_fishingRod").addEventListener("click",craftFishingRod);$("closeChest").addEventListener("click",()=>{$("chestPanel").hidden=true;syncXpPanel();});$("chestItems").addEventListener("click",e=>{const d=e.target.closest("[data-deposit]"),w=e.target.closest("[data-withdraw]");if(d)moveChestItem(d.dataset.deposit,1);else if(w)moveChestItem(w.dataset.withdraw,-1);});
["planks","bricks","rope","nails","glass","cloth","marbleSlabs","ironParts","templeFoundation","templeColumn","templeBeam","templeMosaic","templeBanner"].forEach(type=>$("make_"+type).addEventListener("click",()=>craftWorkshopItem(type)));
["axe","pickaxe","shovel"].forEach(type=>$("upgradeTool_"+type).addEventListener("click",()=>upgradeTool(type)));
$("usePotion").addEventListener("click", usePotion);
$("questBtn").addEventListener("click", () => { $("questPanel").hidden = false; updateQuestUI(); syncXpPanel(); });
$("closeQuests").addEventListener("click", () => { $("questPanel").hidden = true; syncXpPanel(); });
$("claimWood").addEventListener("click", () => claimQuest("wood"));

$("claimIron").addEventListener("click", () => claimQuest("iron"));
$("claimDailyWood").addEventListener("click",()=>claimDailyMission("wood"));
$("claimDailyIron").addEventListener("click",()=>claimDailyMission("iron"));
$("claimDailyHarvest").addEventListener("click",()=>claimDailyMission("harvest"));
$("upgradeBtn").addEventListener("click", () => { $("upgradePanel").hidden = false; updateUpgradeUI(); syncXpPanel(); });
$("closeUpgrades").addEventListener("click", () => { $("upgradePanel").hidden = true; syncXpPanel(); });
$("upgradeHealth").addEventListener("click", () => buyUpgrade("health"));
$("upgradeSpeed").addEventListener("click", () => buyUpgrade("speed"));
$("upgradeAttack").addEventListener("click", () => buyUpgrade("attack"));
$("mapBtn").addEventListener("click", () => { $("mapPanel").hidden = false; drawWorldMap(); syncXpPanel(); });
$("closeMap").addEventListener("click", () => { $("mapPanel").hidden = true; syncXpPanel(); });


function getWorldMapState(){
  if(templeMode){
    const points=[
      {x:145,y:750,label:"ورودی",color:"#d8c18c",kind:"exit"},
      {x:1040,y:520,label:"مهر مرکزی",color:"#7bd6c9"},
      {x:2020,y:750,label:"دروازه",color:"#d8c18c"},
      {x:1780,y:1080,label:"گنج پنهان",color:"#e9c66f",kind:"treasure"},
      ...templeEnemies.filter(e=>e.alive).map(e=>({x:e.x,y:e.y,label:e.kind==="templeBoss"?"باس":"نگهبان",color:e.kind==="templeBoss"?"#f06c63":"#dc9b79",kind:e.kind==="templeBoss"?"boss":"enemy"}))
    ];
    return {key:"temple",title:"معبد باستانی • طبقه "+templeFloor,w:TEMPLE.w,h:TEMPLE.h,points,legend:"🟡 تو • 🔴 دشمن‌ها • 🟨 گنج • 🚪 ورودی و دروازه"};
  }
  if(homeInterior){
    return {key:"home",title:"داخل خانه",w:760,h:520,points:[],legend:"🟡 موقعیت تو داخل خانه"};
  }
  if(townMode){
    const points=townPeople.map(p=>({x:p.x,y:p.y,label:p.name,color:p.id==="naderi"?"#e6c477":p.id==="rezaei"?"#8ed08d":"#9dc7d7",kind:"npc"}));
    points.push({x:1200,y:1700,label:"خروج جنگل",color:"#d8c18c",kind:"exit"});
    return {key:"town",title:"شهر سبز",w:TOWN.w,h:TOWN.h,points,legend:"🟡 تو • 🔵 اهالی شهر • 🟨 فروشگاه‌ها و خروجی"};
  }
  if(mineMode)return mineMapState();
  if(caveMode){
    const points=[
      {x:800,y:1080,label:"خروج",color:"#d8c18c",kind:"exit"},
      ...caveChests.map(ch=>({x:ch.x,y:ch.y,label:ch.opened?"صندوق باز":"صندوق",color:ch.opened?"#8f9b86":"#e6c477",kind:"treasure"})),
      ...caveResources.filter(r=>r.type==="crystal"&&r.hp>0).map(r=>({x:r.x,y:r.y,label:"کریستال",color:"#78d9df",kind:"crystal"})),
      ...caveEnemies.filter(e=>e.alive).map(e=>({x:e.x,y:e.y,label:"موجود",color:"#ee7770",kind:"enemy"}))
    ];
    return {key:"cave",title:"غار جنگلی",w:CAVE.w,h:CAVE.h,points,legend:"🟡 تو • 🔴 دشمن • 🟦 کریستال • 🟨 صندوق • 🚪 خروج"};
  }
  const points=[
    {x:700,y:520,label:"خانه",color:"#e5c77f",kind:"home"},
    {x:1900,y:450,label:"سامان",color:"#91c99b",kind:"npc"},
    {x:2310,y:900,label:"شهر سبز",color:"#8fc5d4",kind:"town"},
    {x:2080,y:1450,label:"غار",color:"#80cbd4",kind:"cave"},
    {x:MINE_ENTRANCE.x,y:MINE_ENTRANCE.y,label:"معدن",color:"#c9a56a",kind:"cave"},
    {x:bridgeStage>=3?3000:2525,y:1710,label:bridgeStage>=3?"دروازه معبد":"پل باستانی",color:"#e2bd78",kind:"temple"},
    ...enemies.filter(e=>e.alive&&e.kind==="forestBoar").map(e=>({x:e.x,y:e.y,label:"گراز",color:"#b77852",kind:"enemy"}))
  ];
  return {key:"forest",title:"جنگل بزرگ",w:WORLD.w,h:WORLD.h,points,riverX:2700,legend:"🟡 تو • 🐗 گرازهای جنگلی • 🏡 خانه • 🧙 سامان • 🏘️ شهر • 🕳️ غار • 🌉 پل و معبد"};
}
function drawWorldMap(){
  const canvas=$("mapCanvas"),mapCtx=canvas.getContext("2d");
  if(!mapCtx)return;
  const w=canvas.width,h=canvas.height,state=getWorldMapState(),pad=24;
  const scale=Math.min((w-pad*2)/state.w,(h-pad*2)/state.h);
  const rw=state.w*scale,rh=state.h*scale,ox=(w-rw)/2,oy=(h-rh)/2;
  const colors={forest:"#355b3d",cave:"#343a40",town:"#b8a276",temple:"#383536",home:"#765238"};
  mapCtx.clearRect(0,0,w,h);
  mapCtx.fillStyle="#111916";mapCtx.fillRect(0,0,w,h);
  mapCtx.fillStyle=colors[state.key]||colors.forest;mapCtx.fillRect(ox,oy,rw,rh);
  mapCtx.save();
  mapCtx.beginPath();mapCtx.rect(ox,oy,rw,rh);mapCtx.clip();
  mapCtx.strokeStyle="rgba(235,226,194,.13)";mapCtx.lineWidth=1;
  for(let i=1;i<8;i++){const gx=ox+rw*i/8,gy=oy+rh*i/6;mapCtx.beginPath();mapCtx.moveTo(gx,oy);mapCtx.lineTo(gx,oy+rh);mapCtx.stroke();mapCtx.beginPath();mapCtx.moveTo(ox,gy);mapCtx.lineTo(ox+rw,gy);mapCtx.stroke();}
  if(state.key==="forest"){
    const rx=ox+state.riverX*scale;mapCtx.fillStyle="#245b68";mapCtx.fillRect(rx-3,oy,6,rh);
    const bridgeY=oy+1710*scale;mapCtx.fillStyle="#b99a66";mapCtx.fillRect(rx-8,bridgeY-3,16,6);
  }else if(state.key==="town"){
    mapCtx.strokeStyle="rgba(244,226,184,.55)";mapCtx.lineWidth=Math.max(3,rw*.018);
    mapCtx.beginPath();mapCtx.moveTo(ox+rw*.5,oy+rh);mapCtx.lineTo(ox+rw*.5,oy+rh*.55);mapCtx.lineTo(ox+rw*.82,oy+rh*.45);mapCtx.stroke();
  }else if(state.key==="temple"){
    mapCtx.strokeStyle="rgba(220,196,150,.35)";mapCtx.lineWidth=2;mapCtx.strokeRect(ox+rw*.08,oy+rh*.08,rw*.84,rh*.84);
    mapCtx.fillStyle="rgba(119,164,153,.16)";mapCtx.fillRect(ox+rw*.35,oy+rh*.22,rw*.3,rh*.56);
  }else if(state.key==="home"){
    mapCtx.strokeStyle="#d7b37a";mapCtx.lineWidth=5;mapCtx.strokeRect(ox+8,oy+8,rw-16,rh-16);
    mapCtx.fillStyle="#9a7048";mapCtx.fillRect(ox+rw*.28,oy+rh*.25,rw*.44,rh*.48);
  }
  const pos=p=>({x:ox+p.x*scale,y:oy+p.y*scale});
  for(const p of state.points){
    const q=pos(p),r=p.kind==="boss"?6:p.kind==="treasure"?5:4;
    mapCtx.fillStyle=p.color;mapCtx.beginPath();
    if(p.kind==="treasure"){mapCtx.rect(q.x-r,q.y-r,r*2,r*2);}else mapCtx.arc(q.x,q.y,r,0,Math.PI*2);
    mapCtx.fill();
    if(p.label){mapCtx.font="bold 11px Tahoma";mapCtx.textAlign="center";mapCtx.textBaseline="bottom";mapCtx.direction="rtl";mapCtx.fillStyle="#fff4d7";mapCtx.shadowColor="#111";mapCtx.shadowBlur=3;mapCtx.fillText(p.label,q.x,q.y-r-3);mapCtx.shadowBlur=0;}
  }
  const playerPos=pos(player);
  mapCtx.fillStyle="#ffe56b";mapCtx.beginPath();mapCtx.arc(playerPos.x,playerPos.y,6,0,Math.PI*2);mapCtx.fill();
  mapCtx.strokeStyle="#fff7c8";mapCtx.lineWidth=2;mapCtx.beginPath();mapCtx.arc(playerPos.x,playerPos.y,10,0,Math.PI*2);mapCtx.stroke();
  mapCtx.restore();
  mapCtx.strokeStyle="#b7a273";mapCtx.lineWidth=2;mapCtx.strokeRect(ox,oy,rw,rh);
  $("mapLocation").textContent=state.title+" • "+Math.round(player.x)+", "+Math.round(player.y);
  $("mapLegend").textContent=state.legend;
}

function syncXpPanel() {
  const panelIds = ["inventory", "upgradePanel", "craftPanel", "questPanel", "npcPanel", "homePanel", "townNpcPanel", "townShopPanel", "farmPanel", "livestockPanel", "bridgePanel", "templePanel", "mapPanel", "elevatorPanel", "restaurantPanel"];
  const hud = $("hud");
  const xp = $("xpPanel");
  xp.hidden = panelIds.some(id => !$(id).hidden);
  // Place the XP bar below the complete, possibly wrapped mobile HUD.
  xp.style.top = Math.ceil(hud.getBoundingClientRect().bottom + 8) + "px";
}
addEventListener("resize", syncXpPanel);
const npcLines = [
  "خوش اومدی، مسافر. من سامانم؛ سال‌های زیادیه که از این جنگل مراقبت می‌کنم. هر وقت راه رو گم کردی یا پرسشی داشتی، پیش من بیا.",
  "اگر تازه شروع کردی، اول از درخت‌ها چوب و از سنگ‌ها مصالح جمع کن. با منابع می‌تونی تجهیزاتت رو بهتر کنی.",
  "غار در بخش شرقی جنگله. با آمادگی واردش شو؛ کریستال‌های کمیاب اونجا پیدا می‌شن.",
  "برای قوی‌تر شدن، شمشیر و زره‌ات رو ارتقا بده. زره آهنی و بعد زره کریستالی آسیب دشمن‌ها رو کمتر می‌کنن.",
  "اگر دنبال کار تازه‌ای هستی، مأموریت تخته‌اعلان رو بررسی کن و گاهی هم سری به اهالی شهر سبز بزن.",
  "یادت باشه مزرعه‌ات رو هر روز آب بدی. محصول رسیده رو می‌تونی پیش خانم رضایی ببری و بفروشی.",
  "هر سفر بزرگی با قدم‌های کوچیک شروع می‌شه. اول خوب آماده شو، بعد برو سراغ ماجراجویی بعدی."
];
function updateNpcQuestUI() {
  const status = $("npcQuestStatus");
  const accept = $("npcQuestAccept");
  const claim = $("npcQuestClaim");
  if (!npcQuest.accepted) {
    status.textContent = "سامان: سه کریستال از غار برام پیدا می‌کنی؟ پاداشش با من!";
    accept.hidden = false;
    claim.hidden = true;
  } else if (npcQuest.claimed) {
    status.textContent = "این مأموریت رو با موفقیت انجام دادی. ممنون قهرمان! ✓";
    accept.hidden = true;
    claim.hidden = true;
  } else {
    status.textContent = (npcQuest.progress >= 3 ? "هر سه کریستال پیدا شد! برگرد پیش سامان 🎉  " : "جمع‌آوری کریستال: ") + Math.min(3, npcQuest.progress) + " / 3";
    accept.hidden = true;
    claim.hidden = npcQuest.progress < 3;
  }
}
function acceptNpcQuest() {
  if (npcQuest.accepted || npcQuest.claimed) return;
  npcQuest.accepted = true;
  // Count crystals already collected so the quest never feels stuck after acceptance.
  npcQuest.progress = Math.max(npcQuest.progress || 0, Math.min(3, bag.crystal || 0));
  updateNpcQuestUI();
  saveQuietly();
  showToast(npcQuest.progress >= 3 ? "مأموریت آماده تحویل است! برگرد پیش سامان 🎉" : "مأموریت سامان شروع شد: ۳ کریستال پیدا کن 💎");
}
function progressNpcCrystal(amount) {
  if (!npcQuest.accepted || npcQuest.claimed) return;
  const before = npcQuest.progress;
  npcQuest.progress = Math.min(3, npcQuest.progress + amount);
  if (npcQuest.progress !== before) {
    updateNpcQuestUI();
    if (npcQuest.progress >= 3) showToast("مأموریت سامان کامل شد! برگرد پیشش 🎉");
  }
}
function claimNpcQuest() {
  if (!npcQuest.accepted || npcQuest.claimed || npcQuest.progress < 3) return;
  npcQuest.claimed = true;
  player.coins += 40;
  const leveled = addXP(50);
  updateUI();
  updateNpcQuestUI();
  saveQuietly();
  showToast(leveled ? "پاداش سامان رو گرفتی! +۴۰ سکه و ارتقای سطح ⭐" : "پاداش سامان: +۴۰ سکه و +۵۰ تجربه 🎁");
}
function openNpcDialogue() {
  if (!npcMet) {
    npcMet = true;
    player.coins += 10;
    const leveled = addXP(15);
    showToast(leveled ? "با سامان آشنا شدی؛ جایزه خوش‌آمدگویی و ارتقای سطح! ⭐" : "با سامان آشنا شدی؛ ۱۰ سکه جایزه گرفتی! 🎁");
  }
  $("npcPanel").hidden = false;
  updateNpcQuestUI();
  advanceNpcDialogue();
  updateUI();
  saveQuietly();
  syncXpPanel();
}
function askSaman(topic) {
  const answers = {
    start: "سامان: اول از اطراف جنگل چوب و سنگ جمع کن، ابزار بساز و مأموریت‌های تخته‌اعلان رو انجام بده. عجله نکن؛ قدم‌به‌قدم قوی‌تر می‌شی.",
    cave: "سامان: ورودی غار در شرق جنگله. داخل غار مراقب اسلایم‌ها و نگهبان کریستالی باش. کریستال‌ها رو جمع کن؛ برای ساخت زره و تجهیزات ارزش دارن.",
    gear: "سامان: منابع لازم رو جمع کن و از میز ساخت استفاده کن. اول زره آهنی بساز و بعد برای زره کریستالی آماده شو؛ زره بهتر آسیب کمتری بهت می‌رسونه.",
    world: "سامان: بذر از خانم رضایی بخر و هر روز مزرعه رو آب بده. محصول رسیده رو بفروش. توی شهر هم با مینا، حنا، ناهید، سعید و خانم رضایی حرف بزن؛ شاید کمکت کنن."
  };
  $("npcDialogue").textContent = answers[topic] || "سامان: هر وقت پرسشی داشتی، یکی از موضوع‌ها رو انتخاب کن.";
  saveQuietly();
}
function advanceNpcDialogue() {
  $("npcDialogue").textContent = npcLines[npcTalkIndex % npcLines.length];
  npcTalkIndex++;
  saveQuietly();
}
const DAILY_MISSION_INFO = {
  wood: { goal: 6, unit: "چوب", reward: 40, label: "جمع‌آوری چوب", icon: "🪵" },
  iron: { goal: 3, unit: "آهن", reward: 40, label: "استخراج آهن", icon: "⛏️" },
  harvest: { goal: 2, unit: "محصول", reward: 40, label: "برداشت محصول", icon: "🧺" }
};
ensureDailyMissions();
function ensureDailyMissions() {
  if(!dailyMissions||typeof dailyMissions!=="object")dailyMissions={day:worldDay,progress:{},claimed:{}};
  if(Number(dailyMissions.day)!==Number(worldDay))dailyMissions={day:worldDay,progress:{wood:0,iron:0,harvest:0},claimed:{wood:false,iron:false,harvest:false}};
  dailyMissions.progress=dailyMissions.progress&&typeof dailyMissions.progress==="object"?dailyMissions.progress:{};
  dailyMissions.claimed=dailyMissions.claimed&&typeof dailyMissions.claimed==="object"?dailyMissions.claimed:{};
  for(const key of Object.keys(DAILY_MISSION_INFO)){
    dailyMissions.progress[key]=Math.max(0,Math.min(DAILY_MISSION_INFO[key].goal,Number(dailyMissions.progress[key])||0));
    dailyMissions.claimed[key]=!!dailyMissions.claimed[key];
  }
}
function progressDailyMission(key,amount=1) {
  ensureDailyMissions();const mission=DAILY_MISSION_INFO[key];if(!mission)return;
  dailyMissions.progress[key]=Math.min(mission.goal,dailyMissions.progress[key]+Math.max(0,Number(amount)||0));
}
function updateDailyMissionUI() {
  ensureDailyMissions();
  for(const [key,mission] of Object.entries(DAILY_MISSION_INFO)){
    const progress=dailyMissions.progress[key],claimed=dailyMissions.claimed[key];
    const suffix=key.charAt(0).toUpperCase()+key.slice(1);
    const text=$("daily"+suffix+"Text"),button=$("claimDaily"+suffix);
    if(text)text.textContent=Math.min(mission.goal,progress)+" / "+mission.goal+" "+mission.unit;
    if(button){button.disabled=claimed||progress<mission.goal;button.textContent=claimed?"جایزه دریافت شد ✓":"دریافت جایزه (۴۰ سکه + ۲۵ XP)";}
  }
  const dayLabel=$("dailyMissionDay");if(dayLabel)dayLabel.textContent="روز "+worldDay+" • با شروع روز بعد تازه می‌شود";
}
function claimDailyMission(key) {
  ensureDailyMissions();const mission=DAILY_MISSION_INFO[key];
  if(!mission||dailyMissions.claimed[key]||dailyMissions.progress[key]<mission.goal){showToast("این مأموریت روزانه هنوز کامل نشده");return;}
  dailyMissions.claimed[key]=true;player.coins+=mission.reward;const leveled=addXP(25);
  updateUI();saveQuietly();showToast(leveled?"جایزه روزانه دریافت شد! سطح جدید ⭐ +۴۰ سکه":"جایزه روزانه دریافت شد! +۴۰ سکه و ۲۵ XP 🎉");
}
function updateQuestUI() {
  const rows = [
    { key: "wood", text: "questWoodText", button: "claimWood", goal: 10, unit: "چوب" },
    { key: "iron", text: "questIronText", button: "claimIron", goal: 5, unit: "آهن" }
  ];
  for (const q of rows) {
    $(q.text).textContent = Math.min(q.goal, quests[q.key]) + " / " + q.goal + " " + q.unit;
    $(q.button).disabled = quests.claimed[q.key] || quests[q.key] < q.goal;
    $(q.button).textContent = quests.claimed[q.key] ? "انجام شد ✓" : "دریافت جایزه (+۲۰ سکه، +۳۰ XP)";
  }
  updateDailyMissionUI();
}
function claimQuest(key) {
  const goals = { wood: 10, iron: 5 };
  if (!goals[key] || quests.claimed[key] || quests[key] < goals[key]) { showToast("این مأموریت هنوز کامل نشده"); return; }
  quests.claimed[key] = true;
  player.coins += 20;
  const leveled = addXP(30);
  updateUI(); saveQuietly();
  showToast(leveled ? "مأموریت کامل شد! سطح جدید ⭐ +۲۰ سکه" : "مأموریت کامل شد! +۲۰ سکه و ۳۰ تجربه 🎉");
}
function craftFishingRod(){if(fishingRodOwned){showToast("چوب ماهیگیری رو قبلاً ساختی");return;}const cost={wood:5,fiber:3,rope:1};if(Object.entries(cost).some(([k,v])=>(bag[k]||0)<v)){showToast("برای چوب ماهیگیری ۵ چوب، ۳ الیاف و ۱ طناب لازمه");return;}Object.entries(cost).forEach(([k,v])=>bag[k]-=v);fishingRodOwned=true;updateUI();updateStationUI();saveQuietly();showToast("چوب ماهیگیری ساخته شد! کنار برکه برو 🎣");}
function updateCraftUI() {
  const furnaceButton=$("craftFurnace");if(furnaceButton){furnaceButton.disabled=bag.coal<20||bag.copperOre<8||!bagCanTransform({coal:20,copperOre:8},{furnaceItem:1});furnaceButton.textContent="🔥 ساخت کوره — ۲۰ ذغال‌سنگ + ۸ سنگ معدن مس";}
  $("craftSword").disabled = player.attackPower >= 5 || bag.iron < 5 || bag.wood < 3;
  $("craftBoots").disabled = player.speed >= 320 || bag.iron < 4 || bag.wood < 6;
  $("craftPotion").disabled = bag.crystal < 2 || bag.iron < 1 || !bagCanTransform({crystal:2,iron:1},{potion:1});
  $("craftIronArmor").disabled = (player.armorLevel||0) >= 1 || bag.iron < 8 || bag.wood < 10;
  $("craftCrystalArmor").disabled = (player.armorLevel||0) >= 2 || (player.armorLevel||0) < 1 || bag.crystal < 5 || bag.iron < 10;
  $("craftSword").textContent = player.attackPower >= 5 ? "⚔️ شمشیر فولادی (حداکثر)" : "⚔️ شمشیر فولادی — ۵ آهن + ۳ چوب";
  $("craftBoots").textContent = player.speed >= 320 ? "👟 چکمه تندرو (حداکثر)" : "👟 چکمه تندرو — ۴ آهن + ۶ چوب";
  $("craftPotion").textContent = "🧪 معجون سلامتی — ۲ کریستال + ۱ آهن";
  $("craftIronArmor").textContent = (player.armorLevel||0) >= 1 ? "🛡️ زره آهنی (ساخته شده)" : "🛡️ زره آهنی — ۸ آهن + ۱۰ چوب";
  $("craftCrystalArmor").textContent = (player.armorLevel||0) >= 2 ? "💎 زره کریستالی (حداکثر)" : "💎 زره کریستالی — ۵ کریستال + ۱۰ آهن";
  $("usePotion").disabled = (bag.potion || 0) < 1 || player.health >= player.maxHealth;
  $("usePotion").textContent = "نوشیدن معجون (" + (bag.potion || 0) + ")";
  updateStationUI();
}
function craft(type) {
  if (type === "sword" && player.attackPower < 5 && bag.iron >= 5 && bag.wood >= 3) {
    bag.iron -= 5; bag.wood -= 3; player.attackPower++;
  } else if (type === "boots" && player.speed < 320 && bag.iron >= 4 && bag.wood >= 6) {
    bag.iron -= 4; bag.wood -= 6; player.speed = Math.min(320, player.speed + 20);
  } else if (type === "potion" && bag.crystal >= 2 && bag.iron >= 1 && bagCanTransform({crystal:2,iron:1},{potion:1})) {
    bag.crystal -= 2; bag.iron -= 1; bag.potion = (bag.potion || 0) + 1;
  } else if (type === "ironArmor" && (player.armorLevel||0) < 1 && bag.iron >= 8 && bag.wood >= 10) {
    bag.iron -= 8; bag.wood -= 10; player.armorLevel = 1;
  } else if (type === "crystalArmor" && (player.armorLevel||0) === 1 && bag.crystal >= 5 && bag.iron >= 10) {
    bag.crystal -= 5; bag.iron -= 10; player.armorLevel = 2;
  } else { showToast("مواد کافی نداری یا این وسیله به حداکثر رسیده"); return; }
  updateUI(); updateCraftUI(); saveQuietly(); showToast("ساخت وسیله با موفقیت انجام شد! 🛠️");
}
const workshopRecipes = {
 planks:{cost:{wood:2},gain:{plank:3},label:"۳ تخته چوب"},bricks:{cost:{stone:2},gain:{brick:2},label:"۲ آجر سنگی"},rope:{cost:{fiber:2},gain:{rope:1},label:"۱ طناب"},nails:{cost:{iron:1},gain:{nail:4},label:"۴ میخ"},glass:{cost:{sand:2},gain:{glass:2},label:"۲ شیشه"},cloth:{cost:{fiber:3},gain:{cloth:1},label:"۱ پارچه"},marbleSlabs:{cost:{marble:2},gain:{marbleSlab:1},label:"۱ تخته مرمر"},ironParts:{cost:{iron:2,nail:2},gain:{ironParts:1},label:"۱ قطعه آهنی"},templeFoundation:{cost:{brick:4,marbleSlab:1},gain:{templeFoundation:1},label:"۱ پایه معبد"},templeColumn:{cost:{marbleSlab:2,ironParts:2},gain:{templeColumn:1},label:"۱ ستون معبد"},templeBeam:{cost:{plank:3,nail:2},gain:{templeBeam:1},label:"۱ تیر سقف"},templeMosaic:{cost:{glass:1,marbleSlab:1},gain:{templeMosaic:1},label:"۱ کاشی موزاییک"},templeBanner:{cost:{cloth:2,rope:1},gain:{templeBanner:1},label:"۱ پرچم تزئینی"}
};
function updateStationUI(){
 const names={wood:"چوب",stone:"سنگ",iron:"آهن",fiber:"الیاف",sand:"شن",marble:"مرمر",plank:"تخته چوب",brick:"آجر",rope:"طناب",nail:"میخ",glass:"شیشه",cloth:"پارچه",marbleSlab:"تخته مرمر",ironParts:"قطعه آهنی"};
 for(const [type,r] of Object.entries(workshopRecipes)){const b=$("make_"+type);if(!b)continue;const ready=Object.entries(r.cost).every(([k,v])=>(bag[k]||0)>=v)&&bagCanTransform(r.cost,r.gain);b.disabled=!ready;b.textContent="ساخت "+r.label+" — نیاز: "+Object.entries(r.cost).map(([k,v])=>v+" "+(names[k]||k)).join(" + ");}
 const rod=$("make_fishingRod");if(rod){const ready=bag.wood>=5&&bag.fiber>=3&&bag.rope>=1;rod.disabled=fishingRodOwned||!ready;rod.textContent=fishingRodOwned?"🎣 چوب ماهیگیری ساخته شده":"🎣 چوب ماهیگیری — نیاز: ۵ چوب + ۳ الیاف + ۱ طناب";}
 updateToolUI();
}
function craftFurnace(){if(bag.coal<20||bag.copperOre<8){showToast("برای ساخت کوره به ۲۰ ذغال‌سنگ و ۸ سنگ معدن مس نیاز داری");return;}if(!bagCanTransform({coal:20,copperOre:8},{furnaceItem:1})){showToast("برای کوره یا مواد مصرفی در کوله جا کافی نداری 🎒");return;}bag.coal-=20;bag.copperOre-=8;bag.furnaceItem=(bag.furnaceItem||0)+1;updateUI();saveQuietly();showToast("یک کوره ساختی! از نوار وسایل انتخابش کن و روی زمین بزن 🔥");}
function craftWorkshopItem(type){const r=workshopRecipes[type];if(!r)return;if(Object.entries(r.cost).some(([k,v])=>(bag[k]||0)<v)){showToast("مواد اولیه کافی نداری");return;}if(!bagCanTransform(r.cost,r.gain)){showToast("برای وسایل ساخته‌شده در کوله جا نداری؛ اول جا باز کن 🎒");return;}Object.entries(r.cost).forEach(([k,v])=>bag[k]-=v);Object.entries(r.gain).forEach(([k,v])=>bag[k]=(bag[k]||0)+v);updateUI();saveQuietly();showToast("ساخته شد: "+r.label+" ✨");}
const SMELT_RECIPES={copperOre:{ingot:"copperIngot",label:"مس",icon:"🟠",seconds:20},ironOre:{ingot:"ironIngot",label:"آهن",icon:"⚪",seconds:60},goldOre:{ingot:"goldIngot",label:"طلا",icon:"🟡",seconds:100},steelOre:{ingot:"steelIngot",label:"فولاد",icon:"🔵",seconds:180},adamantiteOre:{ingot:"adamantiteIngot",label:"آدامانتیوم",icon:"🟣",seconds:280}};
function placeFurnace(x,y){if(!bag.furnaceItem){showToast("کوره‌ای برای جای‌گذاری نداری");return;}if(caveMode||townMode||templeMode||homeInterior||x<55||y<55||x>WORLD.w-55||y>WORLD.h-55||Math.abs(x-2700)<115||Math.hypot(x-playerHome.x,y-playerHome.y)<115||Math.hypot(x-samanHome.x,y-samanHome.y)<100||Math.hypot(x-CHEST_POS.x,y-CHEST_POS.y)<65||Math.hypot(x-LIVESTOCK_PEN.x,y-LIVESTOCK_PEN.y)<145||farmPlots.some(p=>Math.hypot(x-p.x,y-p.y)<44)||furnaces.some(f=>Math.hypot(x-f.x,y-f.y)<76)){showToast("اینجا جای مناسبی برای کوره نیست؛ کمی فضای خالی انتخاب کن");return;}bag.furnaceItem--;furnaces.push({id:"furnace-"+Date.now()+"-"+Math.random().toString(36).slice(2),x,y,activeOre:null,remaining:0,ready:false});inventorySelected=null;updateUI();saveQuietly();showToast("کوره در اینجا قرار گرفت 🔥");}
function interactFurnace(f){if(f.ready){const r=SMELT_RECIPES[f.activeOre];if(!r)return;if(!bagCanAdd(1,r.ingot)){showToast("کوله‌پشتی پره؛ برای برداشتن شمش جا باز کن 🎒");return;}bag[r.ingot]=(bag[r.ingot]||0)+1;f.activeOre=null;f.remaining=0;f.ready=false;updateUI();saveQuietly();showToast("یک شمش "+r.label+" برداشتی! "+r.icon);return;}if(f.activeOre){showToast("کوره هنوز روشنه؛ "+Math.ceil(f.remaining)+" ثانیه دیگه آماده می‌شه");return;}const oreKey=inventorySelected&&inventorySelected.startsWith("bag:")?inventorySelected.slice(4):"",r=SMELT_RECIPES[oreKey];if(!r){showToast("اول سنگ معدن موردنظرت رو از نوار وسایل انتخاب کن");return;}if((bag[oreKey]||0)<5||bag.coal<1){showToast("برای یک شمش به ۵ سنگ معدن و ۱ ذغال‌سنگ نیاز داری");return;}bag[oreKey]-=5;bag.coal--;f.activeOre=oreKey;f.remaining=r.seconds;f.ready=false;updateUI();saveQuietly();showToast("کوره برای ذوب "+r.label+" روشن شد! 🔥");}
function updateFurnaces(dt){let done=false;for(const f of furnaces){if(!f.activeOre||f.ready)continue;f.remaining=Math.max(0,(Number(f.remaining)||0)-dt);if(f.remaining<=0){f.ready=true;done=true;}}if(done){saveQuietly();showToast("ذوب فلز کامل شد؛ شمش آماده‌ی برداشتن است! ✨");}}
function drawFurnaces(){for(const f of furnaces){const x=f.x-camera.x,y=f.y-camera.y;if(x<-55||x>viewW+55||y<-65||y>viewH+55)continue;ctx.fillStyle="rgba(0,0,0,.28)";ctx.beginPath();ctx.ellipse(x,y+18,24,8,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#393633";ctx.fillRect(x-20,y-25,40,43);ctx.fillStyle="#80513a";ctx.fillRect(x-16,y-21,32,34);ctx.fillStyle="#24201e";ctx.fillRect(x-10,y-7,20,18);if(f.activeOre&&!f.ready){ctx.fillStyle="#ff8b32";ctx.fillRect(x-7,y+1,14,8);ctx.fillStyle="#ffd36a";ctx.fillRect(x-4,y-4,8,6);}else{ctx.fillStyle="#4b4038";ctx.fillRect(x-7,y+1,14,8);}ctx.fillStyle="#aaa096";ctx.fillRect(x-8,y-31,16,7);if(f.ready){const r=SMELT_RECIPES[f.activeOre];if(r){ctx.fillStyle="rgba(20,18,15,.82)";ctx.fillRect(x-18,y-62,36,25);ctx.font="20px Tahoma";ctx.textAlign="center";ctx.fillText(r.icon,x,y-43);ctx.textAlign="start";}}}}

function toolLevelName(type){return ["چوبی","آهنی","کریستالی"][Math.max(0,Math.min(2,toolLevels[type]||0))];}
function toolUpgradeCost(type){
 const level=toolLevels[type]||0;
 if(level===0){return type==="axe"?{iron:4,plank:3,nail:2}:type==="pickaxe"?{iron:5,plank:2,ironParts:1}:{iron:3,plank:2,ironParts:1};}
 if(level===1)return type==="axe"?{crystal:3,ironParts:2,marbleSlab:1}:type==="pickaxe"?{crystal:4,ironParts:2,marbleSlab:1}:{crystal:2,ironParts:1,marbleSlab:1};
 return null;
}
function toolCostLabel(cost){return Object.entries(cost).map(([k,v])=>v+" "+({iron:"آهن",plank:"تخته",nail:"میخ",ironParts:"قطعه آهنی",crystal:"کریستال",marbleSlab:"تخته مرمر"}[k]||k)).join(" + ");}
function updateToolUI(){
 const names={axe:"تبر",pickaxe:"کلنگ",shovel:"بیل"};
 for(const type of Object.keys(names)){
  const b=$("upgradeTool_"+type);if(!b)continue;
  const level=toolLevels[type]||0,cost=toolUpgradeCost(type);
  b.disabled=!cost||Object.entries(cost).some(([k,v])=>(bag[k]||0)<v);
  b.textContent=level>=2?"✨ "+names[type]+" کریستالی (حداکثر)":(level===0?"⚒️ ارتقای "+names[type]+" چوبی به آهنی":"💎 ارتقای "+names[type]+" آهنی به کریستالی")+" — "+toolCostLabel(cost||{});
 }
}
function upgradeTool(type){
 if(!Object.prototype.hasOwnProperty.call(toolLevels,type))return;
 const cost=toolUpgradeCost(type);if(!cost){showToast("این ابزار به بالاترین سطح رسیده");return;}
 if(Object.entries(cost).some(([k,v])=>(bag[k]||0)<v)){showToast("برای ارتقای این ابزار مواد کافی نداری");return;}
 Object.entries(cost).forEach(([k,v])=>bag[k]-=v);toolLevels[type]++;
 updateUI();saveQuietly();showToast(({axe:"تبر",pickaxe:"کلنگ",shovel:"بیل"})[type]+" به سطح "+toolLevelName(type)+" ارتقا پیدا کرد! 🛠️");
}
function craftWorkshopItem(type){
 const r=workshopRecipes[type];if(!r)return;
 if(Object.entries(r.cost).some(([k,v])=>(bag[k]||0)<v)){showToast("مواد اولیه کافی نداری");return;}
 Object.entries(r.cost).forEach(([k,v])=>bag[k]-=v);
 Object.entries(r.gain).forEach(([k,v])=>bag[k]=(bag[k]||0)+v);
 updateUI();saveQuietly();showToast("ساخته شد: "+r.label+" ✨");
}
function usePotion() {
  if (!(bag.potion > 0) || player.health >= player.maxHealth) { showToast("معجون نداری یا جانت پر است"); return; }
  bag.potion--; player.health = Math.min(player.maxHealth, player.health + 3);
  updateUI(); updateCraftUI(); saveQuietly(); showToast("معجون استفاده شد؛ جانت بازیابی شد 🧪");
}
function updateUpgradeUI() {
  const points = player.skillPoints || 0;
  $("skillPoints").textContent = points;
  $("upgradeHealth").disabled = points < 1 || player.maxHealth >= 10;
  $("upgradeSpeed").disabled = points < 1 || player.speed >= 280;
  $("upgradeAttack").disabled = points < 1 || player.attackPower >= 3;
  $("upgradeHealth").textContent = player.maxHealth >= 10 ? "❤️ جان (حداکثر)" : "❤️ افزایش جان " + player.maxHealth + " ← " + (player.maxHealth + 1);
  $("upgradeSpeed").textContent = player.speed >= 280 ? "👟 سرعت (حداکثر)" : "👟 افزایش سرعت " + player.speed + " ← " + Math.min(280, player.speed + 15);
  $("upgradeAttack").textContent = player.attackPower >= 3 ? "⚔️ قدرت حمله (حداکثر)" : "⚔️ افزایش قدرت حمله " + player.attackPower + " ← " + (player.attackPower + 1);
}
function buyUpgrade(type) {
  if (player.skillPoints < 1) { showToast("برای ارتقا امتیاز مهارت نداری"); return; }
  if (type === "health" && player.maxHealth < 10) { player.maxHealth++; player.health = Math.min(player.maxHealth, player.health + 1); }
  else if (type === "speed" && player.speed < 280) player.speed = Math.min(280, player.speed + 15);
  else if (type === "attack" && player.attackPower < 3) player.attackPower++;
  else { showToast("این قابلیت به حداکثر رسیده"); return; }
  player.skillPoints--;
  updateUI(); saveQuietly();
  showToast("ارتقا با موفقیت انجام شد! 💪");
}

function update(dt) {
  fishingCooldown=Math.max(0,fishingCooldown-dt);
  updateFurnaces(dt);
  restaurantBuffs.attack=Math.max(0,restaurantBuffs.attack-dt);restaurantBuffs.speed=Math.max(0,restaurantBuffs.speed-dt);
  if(restaurantMode){restaurantWaiter.timer-=dt;if(restaurantWaiter.timer<=0){const stops=[[245,430],[655,430],[450,350],[330,520],[570,520]],next=stops[Math.floor(Math.random()*stops.length)];restaurantWaiter.targetX=next[0];restaurantWaiter.targetY=next[1];restaurantWaiter.timer=2.8+Math.random()*1.5;}const dx=restaurantWaiter.targetX-restaurantWaiter.x,dy=restaurantWaiter.targetY-restaurantWaiter.y,d=Math.hypot(dx,dy);if(d>3){restaurantWaiter.x+=dx/d*58*dt;restaurantWaiter.y+=dy/d*58*dt;}}
  worldClock += dt * 8;
  if(worldClock >= 1440){worldClock -= 1440;worldDay++;activateDailyForecast();onNewFarmDay();saveQuietly();}
  if (!templeMode && !caveMode && !homeInterior && !townMode) updateWeather(dt);
  if(townMode&&!shopInteriorMode&&!restaurantMode)townSchedule(dt);
  attackCooldown=Math.max(0,attackCooldown-dt); attackFlash=Math.max(0,attackFlash-dt); damageCooldown=Math.max(0,damageCooldown-dt); templeTrapCooldown=Math.max(0,templeTrapCooldown-dt);
  updateCombatEffects(dt);
  let debuffChanged=false;
  for(const key of ["slow","blind"]){if(playerDebuffs[key]>0){playerDebuffs[key]=Math.max(0,playerDebuffs[key]-dt);if(playerDebuffs[key]===0)debuffChanged=true;}}
  if(debuffChanged)updateDebuffUI();
  const activeEnemies = templeMode ? templeEnemies : (caveMode || homeInterior || townMode) ? (caveMode ? caveEnemies : []) : enemies;
  for(const enemy of activeEnemies){
    if(enemy.kind==="forestBoar"&&enemy.defeatTimer>0)
      enemy.defeatTimer=Math.max(0,enemy.defeatTimer-dt);
    if(enemy.hitFlashTimer>0)enemy.hitFlashTimer=Math.max(0,enemy.hitFlashTimer-dt);
    if(!enemy.alive){
      if(enemy.kind==="forestBoar")enemy.walking=false;
      enemy.respawnTimer = Math.max(0, enemy.respawnTimer - dt);
      if(enemy.respawnTimer <= 0 && enemy.kind!=="templeBoss"){
        if(enemy.kind==="forestBoar"){
          const spawn=findForestBoarRespawnPosition(enemy);
          if(spawn){
            enemy.spawnX=spawn.x;enemy.spawnY=spawn.y;
            enemy.alive=true;enemy.hp=enemy.max;enemy.x=spawn.x;enemy.y=spawn.y;enemy.walking=false;enemy.hitFlashTimer=0;enemy.defeatTimer=0;
          }
        }else{
          enemy.alive=true;enemy.hp=enemy.max;enemy.x=enemy.spawnX;enemy.y=enemy.spawnY;
        }
      }
      continue;
    }
    const ex=player.x-enemy.x,ey=player.y-enemy.y,distance=Math.hypot(ex,ey)||1;
    if(enemy.kind==="forestBoar"){
      enemy.walking=false;
      if(Math.abs(ex)>2)enemy.facing=ex<0?-1:1;
    }
    let chaseSpeed = templeMode ? 56+templeFloor*6+(enemy.kind==="templeBoss"?12:0) : caveMode ? 48 : 72;
    if(enemy.kind==="worm")chaseSpeed=62;
    if(enemy.kind==="forestBoar")chaseSpeed=58;
    if(enemy.kind==="fairy"){chaseSpeed=48;enemy.y+=Math.sin(animTime*4+enemy.spawnX*.01)*13*dt;}
    if(enemy.kind==="mimic")chaseSpeed=34;
    const attackRange=enemy.kind==="fairy"?48:enemy.kind==="mimic"?42:30;
    if(distance<300&&distance>attackRange){
      if(enemy.kind==="forestBoar")enemy.walking=true;
      enemy.x+=ex/distance*chaseSpeed*dt;enemy.y+=ey/distance*chaseSpeed*dt;
    }
    else if(distance<=attackRange&&damageCooldown<=0){
      const armorLevel=Math.max(0,Math.min(2,player.armorLevel||0));
      const baseDamage=templeMode?(enemy.kind==="templeBoss"?1.15+templeFloor*.24:.8+templeFloor*.13):enemy.kind==="mimic"?2.4:enemy.kind==="fairy"?1.5:enemy.kind==="worm"?1.2:1;
      const incomingDamage=baseDamage*(armorLevel===0?1:armorLevel===1?0.7:0.4);
      player.health=Math.max(0,Math.round((player.health-incomingDamage)*10)/10);
      damageCooldown=1;
      if(enemy.kind==="worm")applyDebuff("slow",4);
      if(enemy.kind==="fairy")applyDebuff("blind",3);
      updateUI();saveQuietly();
      if(player.health<=0){if(templeMode)templeDefeatPlayer();else{player.health=player.maxHealth;player.x=caveMode?800:1200;player.y=caveMode?1015:900;showToast("انرژیت تمام شد؛ جانت بازیابی شد");updateUI();}}
      else showToast(caveMode?"نگهبان کریستالی بهت ضربه زد! 💎":"موجود بهت ضربه زد! ❤️");
    }
  }
  if(templeMode&&templeTrapCooldown<=0){
    const trap=TEMPLE_TRAPS.find(t=>templeTrapActive(t)&&Math.hypot(player.x-t.x,player.y-t.y)<t.r*.62);
    if(trap){const armorLevel=Math.max(0,Math.min(2,player.armorLevel||0)),damage=(.85+templeFloor*.12)*(armorLevel===0?1:armorLevel===1?.7:.4);player.health=Math.max(0,Math.round((player.health-damage)*10)/10);templeTrapCooldown=1.35;updateUI();saveQuietly();if(player.health<=0)templeDefeatPlayer();else showToast("تله‌ی باستانی فعال شد! از نشان‌های سرخ دور شو ⚠️");}
  }
  if (!templeMode && !caveMode && !homeInterior && !townMode) {
    const night = worldClock >= 20 * 60 || worldClock < 6 * 60;
    const targetX = night ? samanHome.x : 1690;
    const targetY = night ? samanHome.y + 72 : 650;
    const sx = targetX - forestNpc.x, sy = targetY - forestNpc.y, sd = Math.hypot(sx, sy);
    forestNpc.walking=sd>8;
    if(forestNpc.walking){forestNpc.facing=Math.abs(sx)>Math.abs(sy)?(sx>0?"right":"left"):(sy>0?"down":"up");forestNpc.x += sx / sd * Math.min(sd, 42 * dt); forestNpc.y += sy / sd * Math.min(sd, 42 * dt);}
  }
  let dx = move.x, dy = move.y;
  if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
  if (keys.has("d") || keys.has("arrowright")) dx += 1;
  if (keys.has("w") || keys.has("arrowup")) dy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) dy += 1;
  if(moveTarget){
    const tx=moveTarget.x-player.x,ty=moveTarget.y-player.y,dist=Math.hypot(tx,ty);
    const stop={resource:58,enemy:76,townNpc:38,forestNpc:42,loot:34,chest:42,farmWater:32,farmPlant:32,farmHarvest:32,farmTill:8,ground:9,temple:12,workshop:48}[moveTarget.type]??10;
    if(dist>stop){dx=tx/dist;dy=ty/dist;}else{dx=0;dy=0;}
  }
  const oldX=player.x,oldY=player.y;
  const len = Math.hypot(dx, dy);
  playerMoving = len > 0.08;
  if (playerMoving) {
    if (Math.abs(dx) > Math.abs(dy)) playerFacing = dx > 0 ? "right" : "left";
    else playerFacing = dy > 0 ? "down" : "up";
    let currentSpeed = player.speed;
    if(restaurantBuffs.speed>0)currentSpeed*=1.10;
    if (currentWeather === "snow") currentSpeed *= 0.8;
    else if (currentWeather === "fog") currentSpeed *= 0.9;
    if(playerDebuffs.slow>0)currentSpeed*=0.55;
    player.x += dx / len * currentSpeed * dt;
    player.y += dy / len * currentSpeed * dt;
    // A deep river divides the forest. Only the completed ancient bridge permits crossing.
    const crossedRiver=(oldX<2700&&player.x>=2700)||(oldX>2700&&player.x<=2700);
    if(!townMode&&!caveMode&&!homeInterior&&crossedRiver&&!(bridgeStage>=3&&player.y>=1620&&player.y<=1800)) player.x=oldX<2700?2648:2752;
  }
  if(interactionTimer>0)interactionTimer=Math.max(0,interactionTimer-dt);
  if(playerActionTimer>0)playerActionTimer=Math.max(0,playerActionTimer-dt);
  tickWorldInteraction(dt);
  audioEnvironment(dt);
  animTime += dt;
  const mw = shopInteriorMode ? 640 : (restaurantMode ? 900 : templeMode ? TEMPLE.w : caveMode ? CAVE.w : homeInterior ? 900 : townMode ? TOWN.w : WORLD.w);
  const mh = shopInteriorMode ? 480 : (restaurantMode ? 650 : templeMode ? TEMPLE.h : caveMode ? CAVE.h : homeInterior ? 650 : townMode ? TOWN.h : WORLD.h);
  player.x=Math.max((caveMode || homeInterior || townMode || shopInteriorMode)?55:24,Math.min(mw-((caveMode || homeInterior || townMode || shopInteriorMode)?55:24),player.x));
  player.y=Math.max((caveMode || homeInterior || townMode || shopInteriorMode)?55:24,Math.min(mh-((caveMode || homeInterior || townMode || shopInteriorMode)?55:24),player.y));
  if(shopInteriorMode){camera.x=(mw-viewW)/2;camera.y=(mh-viewH)/2;}
  else{camera.x=Math.max(0,Math.min(mw-viewW,player.x-viewW/2));camera.y=Math.max(0,Math.min(mh-viewH,player.y-viewH/2));}
  $("homeBtn").hidden=true;$("townBtn").hidden=true;$("townExitBtn").hidden=true;
  $("shopInteriorExitBtn").hidden=!shopInteriorMode;
  const bridgeDistance=Math.hypot(player.x-2525,player.y-1710),gateDistance=Math.hypot(player.x-3000,player.y-1710);
  $("bridgeBtn").hidden=templeMode||townMode||caveMode||homeInterior||(bridgeStage>=3?gateDistance>125:bridgeDistance>145);
  $("bridgeBtn").textContent=bridgeStage>=3?"🏛️ دروازه معبد":"🌉 پل باستانی";
  $("townClock").hidden=templeMode||homeInterior||caveMode;
  {const hh=Math.floor(worldClock/60),mm=Math.floor(worldClock%60),night=hh>=20||hh<6;$("townClock").textContent=(night?"🌙 ":"☀️ ")+String(hh).padStart(2,"0")+":"+String(mm).padStart(2,"0")+" • روز "+worldDay;}
  $("farmBtn").hidden=true;
  const nearTownPerson=townMode&&!shopInteriorMode&&!restaurantMode?townPeople.find(p=>Math.hypot(player.x-p.x,player.y-p.y)<115):null;
  $("townNpcBtn").hidden=true;
  $("townNpcBtn").textContent=nearTownPerson?"💬 صحبت با "+nearTownPerson.name:"💬 صحبت با اهالی";
  $("shopInteriorEnterBtn").hidden=!(nearTownPerson&&(nearTownPerson.id==="naderi"||nearTownPerson.id==="rezaei"))||shopInteriorMode;
  if(nearTownPerson&&nearTownPerson.id==="naderi")$("shopInteriorEnterBtn").textContent="🏪 ورود به مغازه";else $("shopInteriorEnterBtn").textContent="🪚 ورود به کارگاه";
  $("npcBtn").hidden = true;
  $("homeBtn").hidden = templeMode || townMode || caveMode || (!homeInterior && Math.hypot(player.x-playerHome.x,player.y-(playerHome.y+45)) > 145);
  $("homeBtn").textContent = homeInterior ? "🚪 خروج از خانه" : "🏡 خانه";
  updateMineButton();
}

function transitionTown(enter){
 $("townFade").classList.add("active");
 setTimeout(()=>{
   if(enter){
     townReturn={x:player.x,y:player.y};townMode=true;caveMode=false;homeInterior=false;shopInteriorMode=false;
     player.x=1200;player.y=1600;moveTarget=null;camera.x=0;camera.y=0;
     showToast("به شهر سبز خوش اومدی! 🏘️");
   }else{
     townMode=false;shopInteriorMode=false;player.x=townReturn.x;player.y=townReturn.y;moveTarget=null;
     showToast("به جنگل برگشتی 🌲");
   }
   $("townFade").classList.remove("active");saveQuietly();
 },240);
}
function townSchedule(dt=0){
 const hour=worldClock/60,night=hour>=21||hour<7;
 const plans={
  mina: night?[450,650]:hour<12?[600,900]:hour<17?[1200,1050]:[450,650],
  hana: night?[550,700]:hour<11?[800,700]:hour<16?[1300,1000]:[550,700],
  nahid: night?[350,750]:hour<9?[500,800]:hour<18?[1000,1100]:[350,750],
  saeed: night?[1200,1450]:hour<12?[1200,1500]:hour<17?[1200,1100]:[1200,1450],
  rezaei: night?[1850,900]:hour<20?[1850,940]:[1850,900],
  naderi: night?[1850,600]:hour<20?[1850,650]:[1850,600]
 };
 townPeople.forEach(p=>{
   const target=plans[p.id];if(!target)return;
   const dx=target[0]-p.x,dy=target[1]-p.y,d=Math.hypot(dx,dy);
   if(d>2&&dt>0){const step=Math.min(d,48*dt);p.vx=dx/d;p.vy=dy/d;p.facing=Math.abs(p.vx)>Math.abs(p.vy)?(p.vx>0?"right":"left"):(p.vy>0?"down":"up");p.x+=p.vx*step;p.y+=p.vy*step;p.walking=true;}
   else {p.walking=false;p.vx=0;p.vy=0;}
 });
 for(let a=0;a<townPeople.length;a++)for(let b=a+1;b<townPeople.length;b++){
  const p=townPeople[a],q=townPeople[b],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
  if(d>0&&d<44){const push=(44-d)*0.5;p.x-=dx/d*push;p.y-=dy/d*push;q.x+=dx/d*push;q.y+=dy/d*push;}
 }
}
const STACK_LIMIT=64;
function stackSlots(amount){return Math.max(0,Math.ceil(Math.max(0,Number(amount)||0)/STACK_LIMIT));}
function bagUsed(){
 let slots=0;
 for(const [key,value] of Object.entries(bag)){if(key!=="seeds")slots+=stackSlots(value);}
 for(const value of Object.values(farmSeedStock))slots+=stackSlots(value);
 slots+=stackSlots(bag.seeds||0);
 return slots;
}
function bagCanAdd(amount=1,key=null,isSeed=false){
 const current=isSeed?(farmSeedStock[key]||0):(bag[key]||0);
 const extra=stackSlots(current+amount)-stackSlots(current);
 return bagUsed()+extra<=backpackCaps[backpackTier];
}
function bagCanTransform(cost,gain){
 const projected={...bag};
 for(const [key,amount] of Object.entries(cost||{}))projected[key]=Math.max(0,(projected[key]||0)-amount);
 for(const [key,amount] of Object.entries(gain||{}))projected[key]=(projected[key]||0)+amount;
 let slots=0;
 for(const [key,value] of Object.entries(projected)){if(key!=="seeds")slots+=stackSlots(value);}
 for(const value of Object.values(farmSeedStock))slots+=stackSlots(value);
 slots+=stackSlots(projected.seeds||0);
 return slots<=backpackCaps[backpackTier];
}
function bagCanAddBatch(entries){
 const projected={...bag},seeds={...farmSeedStock};
 for(const entry of entries){const target=entry.seed?seeds:projected;target[entry.key]=(target[entry.key]||0)+entry.amount;}
 let slots=0;
 for(const [key,value] of Object.entries(projected)){if(key!=="seeds")slots+=stackSlots(value);}
 for(const value of Object.values(seeds))slots+=stackSlots(value);
 slots+=stackSlots(projected.seeds||0);
 return slots<=backpackCaps[backpackTier];
}
function bagAdd(key,amount){if(!bagCanAdd(amount,key)){showToast("کوله‌پشتی پره! پیش آقای نادری ظرفیتش رو ارتقا بده 🎒");return false;}bag[key]=(bag[key]||0)+amount;return true;}

const INVENTORY_LABELS={furnaceItem:"کوره",copperIngot:"شمش مس",ironIngot:"شمش آهن",goldIngot:"شمش طلا",steelIngot:"شمش فولاد",adamantiteIngot:"شمش آدامانتیوم",copperOre:"سنگ معدن مس",coal:"زغال‌سنگ",ironOre:"سنگ معدن آهن",goldOre:"سنگ معدن طلا",steelOre:"سنگ معدن فولاد",adamantiteOre:"سنگ معدن آدمانتیوم",wood:"چوب",stone:"سنگ",iron:"آهن",crystal:"کریستال",potion:"معجون",egg:"تخم‌مرغ",milk:"شیر",carp:"کپور",perch:"ماهی سوف",trout:"قزل‌آلا",fiber:"الیاف",sand:"شن",marble:"مرمر",plank:"تخته چوب",brick:"آجر",rope:"طناب",nail:"میخ",glass:"شیشه",cloth:"پارچه",marbleSlab:"تخته مرمر",ironParts:"قطعه آهنی",templeFoundation:"پایه معبد",templeColumn:"ستون معبد",templeBeam:"تیر معبد",templeMosaic:"موزاییک",templeBanner:"پرچم معبد"};
const INVENTORY_ICONS={furnaceItem:"🔥",copperIngot:"🟠",ironIngot:"⚪",goldIngot:"🟡",steelIngot:"🔵",adamantiteIngot:"🟣",copperOre:"🟠",coal:"⚫",ironOre:"⚪",goldOre:"🟡",steelOre:"🔵",adamantiteOre:"🟣",wood:"🪵",stone:"🪨",iron:"⛓️",crystal:"💎",potion:"🧪",egg:"🥚",milk:"🥛",carp:"🐟",perch:"🐠",trout:"🐟",fiber:"🧵",sand:"🏖️",marble:"⬜",plank:"🪚",brick:"🧱",rope:"🪢",nail:"🔩",glass:"🪟",cloth:"🧶",marbleSlab:"◻️",ironParts:"⚙️",templeFoundation:"🏛️",templeColumn:"🏛️",templeBeam:"🪵",templeMosaic:"🎨",templeBanner:"🚩"};
function inventoryItems(){
 const items=[];
 for(const [key,value] of Object.entries(bag)){
  if(key==="seeds"||!(Number(value)>0))continue;
  const crop=FARM_CROPS[key];
  items.push({id:"bag:"+key,name:crop?crop.name:(INVENTORY_LABELS[key]||key),icon:crop?crop.icon:(INVENTORY_ICONS[key]||"📦"),count:value,kind:crop?"محصول":"منبع",detail:"در کوله‌پشتی • "+stackSlots(value)+" استک (هر استک تا ۶۴)"});
 }
 for(const [key,value] of Object.entries(farmSeedStock)){
  if(Number(value)>0){const crop=FARM_CROPS[key];items.push({id:"seed:"+key,name:"بذر "+crop.name,icon:crop.icon,count:value,kind:"بذر",detail:FARM_SEASONS[crop.season]+" • "+stackSlots(value)+" استک (هر استک تا ۶۴)"});}
 }
 const tiers=["چوبی","آهنی","کریستالی"];
 items.push(
  {id:"gear:hand",name:"دست خالی",icon:"🖐️",count:"",kind:"حالت",detail:"برای راه رفتن بدون ابزار",equip:"hand"},
  ...(fishingRodOwned?[{id:"gear:fishingRod",name:"چوب ماهیگیری",icon:"🎣",count:"",kind:"ابزار",detail:"برای صید ماهی کنار آب",equip:"fishingRod"}]:[]),
  {id:"gear:axe",name:"تبر",icon:"🪓",count:tiers[toolLevels.axe]||"چوبی",kind:"ابزار",detail:"فقط برای درخت و الیاف",equip:"axe"},
  {id:"gear:pickaxe",name:"کلنگ",icon:"⛏️",count:tiers[toolLevels.pickaxe]||"چوبی",kind:"ابزار",detail:"برای سنگ و معدن",equip:"pickaxe"},
  {id:"gear:shovel",name:"بیل",icon:"🪏",count:tiers[toolLevels.shovel]||"چوبی",kind:"ابزار",detail:"برای شخم و شن",equip:"shovel"},
  {id:"gear:watering",name:"آب‌پاش",icon:"💧",count:wateringCanWater+"/"+WATERING_CAN_MAX,kind:"ابزار",detail:"برای آبیاری؛ برای پر کردن روی برکه بزن",equip:"watering"},
   {id:"gear:scythe",name:"داس",icon:"🌾",count:"ابزار",kind:"ابزار",detail:"برای برداشت محصولات رسیده",equip:"scythe"},
  {id:"gear:sword",name:"شمشیر",icon:"⚔️",count:"قدرت "+player.attackPower,kind:"سلاح",detail:"برای نبرد",equip:"sword"},
  {id:"gear:armor",name:"زره",icon:"🛡️",count:["بدون زره","آهنی","کریستالی"][Math.max(0,Math.min(2,player.armorLevel||0))],kind:"تجهیزات",detail:"کاهش آسیب دریافتی"},
  {id:"gear:boots",name:"چکمه",icon:"🥾",count:"سرعت "+player.speed,kind:"تجهیزات",detail:"افزایش سرعت حرکت"}
 );
 return items;
}
function renderInventory(){
 const grid=$("inventoryGrid");if(!grid)return;
 const items=inventoryItems(),ids=items.map(v=>v.id);
 inventoryOrder=[...inventoryOrder.filter(id=>ids.includes(id)),...ids.filter(id=>!inventoryOrder.includes(id))];
 const byId=new Map(items.map(v=>[v.id,v]));
 const ordered=inventoryOrder.map(id=>byId.get(id)).filter(Boolean);
 grid.innerHTML=ordered.map(item=>{
  let action="";
  if(item.equip)action='<button type="button" class="inventory-equip" data-equip="'+item.equip+'">انتخاب</button>';
  else if(item.id.startsWith("bag:")||item.id.startsWith("seed:"))action='<button type="button" class="inventory-discard" data-discard="'+item.id+'" aria-label="حذف '+item.name+'">🗑 حذف</button>';
  return '<div class="inventory-item '+(inventorySelected===item.id?"selected":"") + '" data-item="'+item.id+'" draggable="true" role="button" tabindex="0"><span class="inventory-item-icon">'+item.icon+'</span><span class="inventory-item-name">'+item.name+'</span><small>'+item.kind+'</small><b class="inventory-item-count">'+item.count+'</b><span class="inventory-item-detail">'+item.detail+'</span>'+action+'</div>';
 }).join("");
 $("inventorySummary").textContent="ظرفیت کوله: "+bagUsed()+" / "+backpackCaps[backpackTier]+" • "+items.length+" نوع وسیله";
}
function renderHotbar(){
 const bar=$("toolHotbar");if(!bar)return;
 const items=inventoryItems(),byId=new Map(items.map(v=>[v.id,v]));
 if(!inventoryOrder.includes("gear:hand"))inventoryOrder.unshift("gear:hand");
 inventoryOrder=[...inventoryOrder.filter(id=>byId.has(id)),...items.map(v=>v.id).filter(id=>!inventoryOrder.includes(id))];
 const scroll=bar.scrollLeft;
 bar.innerHTML=inventoryOrder.map(id=>byId.get(id)).filter(Boolean).map(item=>{
  const tool=item.equip||"",selected=tool?tool===selectedTool:inventorySelected===item.id;
  return '<button type="button" class="hotbar-item '+(selected?"selected":"")+'" '+(tool?'data-tool="'+tool+'"':'data-hot-item="'+item.id+'"')+' title="'+item.name+'"><span>'+item.icon+'</span><small>'+item.name+'</small><b class="hotbar-count">'+item.count+'</b></button>';
 }).join("");
 bar.scrollLeft=scroll;
}
function discardInventoryItem(id){
 if(!id||(!id.startsWith("bag:")&&!id.startsWith("seed:")))return;
 const item=inventoryItems().find(v=>v.id===id);if(!item)return;
 if(!window.confirm("همه‌ی "+item.name+"ها ("+item.count+") از کوله حذف بشن؟"))return;
 if(id.startsWith("bag:"))bag[id.slice(4)]=0;else farmSeedStock[id.slice(5)]=0;
 inventorySelected=null;updateUI();saveQuietly();showToast(item.name+" از کوله حذف شد");
}
function swapInventoryItems(a,b){
 if(!a||!b||a===b)return;
 const ia=inventoryOrder.indexOf(a),ib=inventoryOrder.indexOf(b);
 if(ia<0||ib<0)return;
 [inventoryOrder[ia],inventoryOrder[ib]]=[inventoryOrder[ib],inventoryOrder[ia]];
 inventorySelected=null;renderInventory();saveQuietly();
}

function openTownNpc(){
 const p=townPeople.find(q=>Math.hypot(player.x-q.x,player.y-q.y)<115);if(!p)return;
 townNpcIndex=townPeople.indexOf(p);
 const lines={mina:["سلام! چه خوب که اومدی شهر سبز. 🌸","امروز هوا برای قدم زدن توی میدان عالیه!"],hana:["سلام، چه خبر؟","من دوست دارم کوچه‌های قدیمی شهر رو بگردم."],nahid:["خوش اومدی عزیزم، مواظب خودت باش. ❤️","این شهر کوچیکه، اما مردمش دل بزرگی دارن."],saeed:["سلام! به شهر سبز خوش اومدی.","من مراقب ورودی و آرامش شهرم."],rezaei:["سلام! من نجار شهرم. 🪚","اگه خانه‌ات رو بزرگ‌تر یا مبلمانش رو عوض کنی، کمکت می‌کنم."],naderi:["سلام! آقای نادری هستم؛ بذر تازه و کوله‌پشتی بهتر دارم. 🎒","هرچی برای مزرعه لازم داری اینجا پیدا می‌شه."]};
 const n=townFriendship[p.id]||0;$("townNpcTitle").textContent=p.name+" • "+p.role;$("townNpcDialogue").textContent=lines[p.id][n%lines[p.id].length];$("townNpcHeart").textContent="💚 میزان آشنایی: "+n;$("townNpcShop").hidden=!["rezaei","naderi"].includes(p.id);$("townNpcShop").textContent=p.id==="rezaei"?"🪚 خدمات نجاری":"🛍️ فروشگاه نادری";$("townNpcPanel").hidden=false;townFriendship[p.id]=Math.min(20,n+1);saveQuietly();syncXpPanel();
}
function nextTownDialogue(){
 const p=townPeople[townNpcIndex];if(!p)return;
 const lines={mina:["از دیدنت خوشحال شدم. 💗","یه روز بیا با هم توی میدان قدم بزنیم!"],hana:["شهر رو بگرد، کلی جای قشنگ داره!","بعداً باز هم با هم حرف می‌زنیم."],nahid:["هر وقت خسته شدی، کمی استراحت کن.","خوشحالم که شهرمون رو دوست داری."],saeed:["مسیر جنگل از همون دروازه‌ایه که وارد شدی.","روز خوبی داشته باشی!"],rezaei:["برای ساخت و تغییر دکور خانه روی من حساب کن!","چوب و پارچه و شیشه‌ات رو بیار تا خانه‌ات رو قشنگ‌تر کنیم."],naderi:["ظرفیت کوله‌ات رو بالا ببر تا بیشتر جمع کنی.","بذر خوب، مزرعه خوب می‌سازه!"]};
 $("townNpcDialogue").textContent=lines[p.id][(townFriendship[p.id]||0)%lines[p.id].length];townFriendship[p.id]=Math.min(20,(townFriendship[p.id]||0)+1);$("townNpcHeart").textContent="💚 میزان آشنایی: "+townFriendship[p.id];saveQuietly();
}
function openTownShop(){const p=townPeople[townNpcIndex];if(!p)return;if(p.id==="rezaei"){$("townNpcPanel").hidden=true;$("carpenterPanel").hidden=false;updateCarpenterUI();syncXpPanel();return;}const hour=worldClock/60;const open=hour>=8&&hour<20;if(!open){const h=Math.floor(hour),m=Math.floor((hour-h)*60);showToast("مغازه نادری از ۸ صبح تا ۸ شب بازه؛ ساعت بازی "+String(h).padStart(2,"0")+":"+String(m).padStart(2,"0")+" است. 🌙");return;} $("townNpcPanel").hidden=true;$("townShopPanel").hidden=false;drawShopPortrait("naderi");updateTownShop();syncXpPanel();}
function activateDailyForecast(){
  if(tvForecast.day===worldDay){
    currentWeather=tvForecast.weather;
    weatherTimer=240+Math.random()*120;
    weatherTransition=1;
    weatherParticles.length=0;
    activeMineLuck=tvForecast.mineLuck;
  }else{
    activeMineLuck="normal";
  }
  activeMineLuckDay=worldDay;
  saveQuietly();
}
function getFarmSeason(){return ["spring","summer","autumn","winter"][Math.floor((worldDay-1)/28)%4];}
function getFarmSeasonDay(){return ((worldDay-1)%28)+1;}
function getFarmTileAt(x,y){return farmPlots.findIndex(p=>Math.hypot(p.x-x,p.y-y)<42);}
function openFarmPanel(){selectedFarmPlot=farmPlots.length?Math.max(0,farmPlots.reduce((best,p,i)=>Math.hypot(p.x-player.x,p.y-player.y)<Math.hypot(farmPlots[best].x-player.x,farmPlots[best].y-player.y)?i:best,0)):-1;$("farmPanel").hidden=false;updateFarmUI();syncXpPanel();}
function onNewFarmDay(){
 ensureDailyMissions();
 if(livestock.chickens>0){if(livestock.chickenFedDay===worldDay-1){livestock.chickenDays++;livestock.eggsReady+=livestock.chickens;}else livestock.chickenDays=0;}
 if(livestock.cows>0){if(livestock.cowFedDay===worldDay-1){livestock.cowDays++;if(livestock.cowDays%2===0)livestock.milkReady+=livestock.cows;}else livestock.cowDays=0;}
 updateLivestockUI();
 updateQuestUI();
 const season=getFarmSeason(),seasonChanged=getFarmSeasonDay()===1;
 for(const p of farmPlots){
  if(p.state==="tilled"&&!p.crop&&Number.isFinite(p.tilledDay)&&p.tilledDay>=0&&worldDay>p.tilledDay){p.state="empty";p.tilledDay=-1;p.wateredDay=-1;}
  if(p.state==="growing"&&p.crop&&p.wateredDay===worldDay-1){
   const crop=FARM_CROPS[p.crop],target=p.harvests>0&&crop.regrow?crop.regrow:crop.days;
   p.growth=Math.min(target,p.growth+1);
  }
  p.wateredDay=-1;
  if(seasonChanged&&p.state==="growing"&&p.crop&&FARM_CROPS[p.crop].season!==season){p.state="tilled";p.crop=null;p.growth=0;p.harvests=0;p.tilledDay=-1;}
 }
 player.energy = player.maxEnergy; playerDebuffs.slow = 0; playerDebuffs.blind = 0; updateDebuffUI(); updateUI();
 showToast("روز "+getFarmSeasonDay()+" از "+FARM_SEASONS[season]+" شروع شد! انرژی کامل شد ⚡🌅");
 updateFarmUI();
}
function updateLivestockUI(){
 const chickenText=livestock.chickens?livestock.chickens+" مرغ • "+(livestock.chickenFedDay===worldDay?"امروز غذا خورده":"امروز غذا نخورده")+" • تخم‌مرغ آماده: "+livestock.eggsReady:"هنوز مرغی نداری";
 const cowText=livestock.cows?livestock.cows+" گاو • "+(livestock.cowFedDay===worldDay?"امروز غذا خورده":"امروز غذا نخورده")+" • شیر آماده: "+livestock.milkReady:"هنوز گاوی نداری";
 $("chickenStatus").textContent=chickenText;$("cowStatus").textContent=cowText;
 $("buyChicken").disabled=livestock.chickens>=4||player.coins<80;$("buyCow").disabled=livestock.cows>=2||player.coins<180;
 $("feedChicken").disabled=!livestock.chickens||livestock.chickenFedDay===worldDay||((bag.wheat||0)+(bag.carrot||0)<livestock.chickens);
 $("feedCow").disabled=!livestock.cows||livestock.cowFedDay===worldDay||((bag.wheat||0)+(bag.carrot||0)<livestock.cows);
 $("collectEggs").disabled=livestock.eggsReady<1;$("collectMilk").disabled=livestock.milkReady<1;
 $("sellAnimalProducts").disabled=(bag.egg||0)+(bag.milk||0)<1;
}
function openLivestockPanel(){$("livestockPanel").hidden=false;updateLivestockUI();syncXpPanel();}
function buyLivestock(type){
 const spec=type==="chicken"?{key:"chickens",max:4,cost:80,label:"مرغ"}:{key:"cows",max:2,cost:180,label:"گاو"};
 if(livestock[spec.key]>=spec.max||player.coins<spec.cost){showToast("سکه کافی نداری یا جایگاه پر شده!");return;}
 player.coins-=spec.cost;livestock[spec.key]++;updateUI();updateLivestockUI();saveQuietly();showToast(spec.label+" جدید به جایگاه اضافه شد! 🐾");
}
function feedLivestock(type){
 const chicken=type==="chicken",count=chicken?livestock.chickens:livestock.cows,key=chicken?"chickenFedDay":"cowFedDay";
 if(!count||livestock[key]===worldDay)return;
 if((bag.wheat||0)+(bag.carrot||0)<count){showToast("برای غذا دادن به همه، به "+count+" گندم یا هویج نیاز داری 🌾");return;}
 let remaining=count;
 for(const crop of ["wheat","carrot"]){const used=Math.min(remaining,bag[crop]||0);bag[crop]-=used;remaining-=used;if(!remaining)break;}
 if(remaining){showToast("برای غذا دادن به همه، به "+count+" گندم یا هویج نیاز داری 🌾");return;}
 livestock[key]=worldDay;updateUI();updateLivestockUI();saveQuietly();showToast("به "+(chicken?"مرغ‌ها":"گاوها")+" غذا دادی! ❤️");
}
function collectAnimalProduct(type){
 const egg=type==="egg",ready=egg?"eggsReady":"milkReady",key=egg?"egg":"milk",label=egg?"تخم‌مرغ":"شیر";
 if(livestock[ready]<1)return;
 if(!bagCanAdd(livestock[ready],key)){showToast("کوله‌پشتی جا نداره؛ اول چند وسیله بفروش یا حذف کن 🎒");return;}
 const amount=livestock[ready];livestock[ready]=0;bag[key]=(bag[key]||0)+amount;
 updateUI();updateLivestockUI();saveQuietly();showToast(amount+" "+label+" جمع کردی! 🧺");
}
function sellAnimalProducts(){
 const total=(bag.egg||0)*12+(bag.milk||0)*24;if(!total){showToast("تخم‌مرغ یا شیری برای فروش نداری");return;}
 bag.egg=0;bag.milk=0;player.coins+=total;updateUI();updateLivestockUI();saveQuietly();showToast("محصولات دامداری فروخته شد! +"+total+" سکه 🪙");
}
function updateFarmUI(){
 const season=getFarmSeason(),crop=FARM_CROPS[selectedCrop],p=farmPlots[selectedFarmPlot];
 $("farmSeason").textContent=FARM_SEASONS[season]+" • روز "+getFarmSeasonDay()+" از ۲۸";
 $("farmPlotsGrid").innerHTML=farmPlots.map((q,i)=>'<button type="button" data-plot="'+i+'" class="'+(i===selectedFarmPlot?'selected':'')+'">'+(q.crop?FARM_CROPS[q.crop].icon+" "+FARM_CROPS[q.crop].name:q.state==="tilled"?"زمین آماده کاشت":"زمین خالی")+(q.state==="growing"?" • "+q.growth+"/"+(q.harvests>0&&FARM_CROPS[q.crop].regrow?FARM_CROPS[q.crop].regrow:FARM_CROPS[q.crop].days)+" روز":"")+'</button>').join("");
 $("farmPlotStatus").textContent=!p?"برای ساخت مزرعه، کنار زمین دلخواهت بایست و «شخم زدن اینجا» را بزن.":p.state==="tilled"?"این زمین شخم خورده و آماده کاشت است. "+(p.wateredDay===worldDay?"امروز آبیاری شده 💧 ":"")+(Number.isFinite(p.tilledDay)&&p.tilledDay>=0?"تا پایان امروز فرصت کاشت داری.":""):p.state==="growing"?(FARM_CROPS[p.crop].name+" • رشد "+p.growth+"/"+(p.harvests>0&&FARM_CROPS[p.crop].regrow?FARM_CROPS[p.crop].regrow:FARM_CROPS[p.crop].days)+" روز • "+(p.growth>=(p.harvests>0&&FARM_CROPS[p.crop].regrow?FARM_CROPS[p.crop].regrow:FARM_CROPS[p.crop].days)?"آماده برداشت 🧺":p.wateredDay===worldDay?"امروز آبیاری شده 💧":"امروز هنوز آب نخورده 💧")):"زمین خالی است.";
  $("farmPlotStatus").textContent+="\nآب آب‌پاش: "+wateringCanWater+" / "+WATERING_CAN_MAX+" 💧";
 $("farmSeeds").textContent=Object.keys(FARM_CROPS).filter(k=>farmSeedStock[k]>0).map(k=>FARM_CROPS[k].icon+" "+farmSeedStock[k]).join(" • ")||"هنوز بذری نداری";
 $("farmCrop").value=selectedCrop;
 $("farmCropInfo").textContent=crop.icon+" "+crop.name+" • رشد "+crop.days+" روز • فروش "+crop.price+" سکه"+(crop.regrow?" • برداشت دوباره هر "+crop.regrow+" روز":"")+" • فصل "+FARM_SEASONS[crop.season];
 $("farmTill").textContent=p?"🪴 شخم زدن زمین انتخاب‌شده":"🪴 شخم زدن اینجا";
 $("farmTill").disabled=!!p&&p.state!=="empty";
 $("farmPlant").disabled=!p||p.state!=="tilled"||farmSeedStock[selectedCrop]<1||crop.season!==season;
 $("farmWater").disabled=!p||(p.state!=="growing"&&p.state!=="tilled")||(p.state==="growing"&&p.growth>=(p.harvests>0&&FARM_CROPS[p.crop].regrow?FARM_CROPS[p.crop].regrow:FARM_CROPS[p.crop].days))||p.wateredDay===worldDay||wateringCanWater<=0;
 $("farmHarvest").disabled=!p||p.state!=="growing"||p.growth<(p.harvests>0&&FARM_CROPS[p.crop].regrow?FARM_CROPS[p.crop].regrow:FARM_CROPS[p.crop].days);
 $("farmPlant").textContent=crop.season===season?"🌱 کاشت "+crop.name:"🔒 مخصوص "+FARM_SEASONS[crop.season];
}
function farmTill(targetX=null,targetY=null){
 if(selectedTool!=="shovel"){showToast("برای شخم‌زدن باید بیل دستت باشه 🪏");return;}
 const offsets={up:[0,-64],down:[0,64],left:[-64,0],right:[64,0]},o=offsets[playerFacing]||offsets.down;
 const rawX=Number.isFinite(targetX)?targetX:player.x+o[0],rawY=Number.isFinite(targetY)?targetY:player.y+o[1];
 const x=Math.max(64,Math.min(WORLD.w-64,Math.round(rawX/64)*64)),y=Math.max(64,Math.min(WORLD.h-64,Math.round(rawY/64)*64));
 if(Math.abs(x-2700)<115||Math.hypot(x-playerHome.x,y-playerHome.y)<145||Math.hypot(x-samanHome.x,y-samanHome.y)<105||Math.hypot(x-LIVESTOCK_PEN.x,y-LIVESTOCK_PEN.y)<155||resources.some(r=>Math.hypot(r.x-x,r.y-y)<48)){showToast("اینجا جای مناسبی برای شخم نیست؛ از دامداری و ساختمان‌ها فاصله بگیر 🌿");return;}
 const existing=getFarmTileAt(x,y);
 if(existing>=0&&farmPlots[existing].state!=="empty"){showToast("این زمین قبلاً آماده شده!");return;}
 if(!useEnergy(3))return;
 if(existing>=0){selectedFarmPlot=existing;farmPlots[existing].state="tilled";farmPlots[existing].tilledDay=worldDay;farmPlots[existing].wateredDay=-1;}
 else{farmPlots.push({id:farmPlots.length,x,y,state:"tilled",crop:null,growth:0,wateredDay:-1,harvests:0,tilledDay:worldDay});selectedFarmPlot=farmPlots.length-1;}
 updateFarmUI();saveQuietly();showToast("زمین جدیدت شخم خورد! 🪴");
}
function farmPlant(){
 const p=farmPlots[selectedFarmPlot],crop=FARM_CROPS[selectedCrop],season=getFarmSeason();
 if(!p||p.state!=="tilled"||farmSeedStock[selectedCrop]<1)return;
 if(crop.season!==season){showToast("این بذر مخصوص "+FARM_SEASONS[crop.season]+" است!");return;}
 farmSeedStock[selectedCrop]--;p.state="growing";p.crop=selectedCrop;p.growth=0;p.harvests=0;p.tilledDay=-1;p.wateredDay=p.wateredDay===worldDay?worldDay:-1;
 updateUI();updateFarmUI();saveQuietly();showToast(crop.name+" کاشته شد! هر روز آبیاریش کن 🌱");
}
function refillWateringCan(){
 if(selectedTool!=="watering"){showToast("برای پر کردن آب‌پاش، اول خود آب‌پاش رو انتخاب کن 💧");return;}
 if(wateringCanWater>=WATERING_CAN_MAX){showToast("آب‌پاش کاملاً پره 💧");return;}
 wateringCanWater=WATERING_CAN_MAX;updateFarmUI();updateUI();saveQuietly();playGameSound("water");showToast("آب‌پاش از برکه پر شد! 💧 ("+WATERING_CAN_MAX+"/"+WATERING_CAN_MAX+")");
}
function farmWater(){
 if(selectedTool!=="watering"){showToast("برای آبیاری باید آب‌پاش رو از نوار ابزار انتخاب کنی 💧");return;}
 const p=farmPlots[selectedFarmPlot];
 if(!p||(p.state!=="growing"&&p.state!=="tilled")){showToast("روی زمین شخم‌خورده یا محصول بزن 💧");return;}
 if(p.wateredDay===worldDay){showToast("این زمین امروز قبلاً آبیاری شده است 💧");return;}
 if(p.state==="growing"){
  const crop=FARM_CROPS[p.crop];if(!crop)return;
  const target=p.harvests>0&&crop.regrow?crop.regrow:crop.days;
  if(p.growth>=target){showToast("این محصول رسیده و آماده‌ی برداشته؛ نیازی به آبیاری نداره 🌾");return;}
 }
 if(wateringCanWater<=0){showToast("آب‌پاش خالیه؛ روی برکه بزن تا دوباره پرش کنی 🌊");return;}
 if(!useEnergy(1))return;
 wateringCanWater--;p.wateredDay=worldDay;updateFarmUI();updateUI();saveQuietly();playGameSound("water");
 showToast((p.state==="tilled"?"زمین شخم‌خورده آبیاری شد 💧":"محصول آبیاری شد 💧")+" آب باقی‌مانده: "+wateringCanWater+"/"+WATERING_CAN_MAX);
}
function farmHarvest(){
 if(selectedTool!=="scythe"){showToast("برای برداشت محصول باید داس رو از نوار ابزار انتخاب کنی 🌾");return;}
 const p=farmPlots[selectedFarmPlot];if(!p||p.state!=="growing")return;
 const crop=FARM_CROPS[p.crop],target=p.harvests>0&&crop.regrow?crop.regrow:crop.days;
 if(p.growth<target)return;
 if(!bagCanAdd(1,p.crop)){showToast("کوله‌پشتی پره! اول ظرفیتش رو ارتقا بده 🎒");return;}
 bag[p.crop]=(bag[p.crop]||0)+1;progressDailyMission("harvest",1);
 if(crop.regrow){p.harvests=(p.harvests||0)+1;p.growth=0;p.wateredDay=-1;}
 else{p.state="tilled";p.crop=null;p.growth=0;p.harvests=0;p.tilledDay=-1;p.wateredDay=-1;}
 updateUI();updateFarmUI();saveQuietly();showToast(crop.name+" برداشت شد! 🧺");
}
function buyCropSeed(type,amount=1){
 const crop=FARM_CROPS[type],qty=Math.max(1,Math.floor(Number(amount)||1));if(!crop)return;
 if(crop.season!==getFarmSeason()){showToast("بذر "+crop.name+" فقط در فصل "+FARM_SEASONS[crop.season]+" فروخته می‌شه.");return;}
 const total=crop.seed*qty;if(player.coins<total){showToast("برای خرید "+qty+" بسته بذر "+crop.name+" به "+total+" سکه نیاز داری.");return;}
 if(!bagCanAdd(qty,type,true)){showToast("برای این تعداد بذر فضای کافی در کوله نداری؛ تعداد رو کمتر کن.");return;}
 player.coins-=total;farmSeedStock[type]=(farmSeedStock[type]||0)+qty;selectedCrop=type;
 updateUI();updateTownShop();updateFarmUI();saveQuietly();showToast(qty+" بسته بذر "+crop.name+" خریدی 🌱");
}
function sellFarmCrops(){let count=0,total=0;for(const [key,crop] of Object.entries(FARM_CROPS)){const n=bag[key]||0;count+=n;total+=n*crop.price;bag[key]=0;}if(!count){showToast("محصولی برای فروش نداری");return;}player.coins+=total;updateUI();updateTownShop();saveQuietly();showToast("آقای نادری محصولاتت رو خرید! +"+total+" سکه 🪙");}
function sellFish(){const prices={carp:10,perch:16,trout:24};let total=0,count=0;for(const [k,v] of Object.entries(prices)){const n=bag[k]||0;count+=n;total+=n*v;bag[k]=0;}if(!count){showToast("ماهی برای فروش نداری");return;}player.coins+=total;updateUI();updateTownShop();saveQuietly();showToast(count+" ماهی فروختی؛ +"+total+" سکه 🪙");}
function drawShopPortrait(id,targetId="shopPortraitCanvas"){
 const canvas=$(targetId);
 if(!canvas)return;
 const ctx=canvas.getContext("2d");
 if(!ctx)return;
 ctx.clearRect(0,0,100,100);
 ctx.imageSmoothingEnabled=false;
 const px=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 px(0,0,100,100,"#d8c6a5");px(4,4,92,92,"#eadfc8");px(7,7,86,86,"#b7c7bd");
 if(id==="naderi"){
  px(8,78,84,22,"#263f50");px(16,73,68,8,"#36596b");px(37,70,26,12,"#d9e1dc");px(44,70,12,20,"#263f50");
  px(39,61,22,17,"#bd8065");px(19,40,9,20,"#c98d70");px(72,40,9,20,"#b87960");
  px(25,25,50,39,"#d7a083");px(29,22,42,43,"#e7b69a");px(25,36,5,24,"#c98d70");px(70,36,5,24,"#bd8065");
  px(31,28,38,8,"#f0c5a8");px(62,39,8,20,"#ca8b70");
  px(22,17,56,17,"#3b2a24");px(18,25,10,20,"#3b2a24");px(72,25,10,18,"#3b2a24");px(27,14,38,6,"#514039");
  px(28,27,13,7,"#3b2a24");px(58,26,13,7,"#3b2a24");px(29,34,16,3,"#493027");px(56,34,16,3,"#493027");
  px(27,38,20,13,"#292b2c");px(53,38,20,13,"#292b2c");px(46,42,8,3,"#292b2c");
  px(30,41,14,7,"#9fc6c9");px(56,41,14,7,"#9fc6c9");px(32,42,4,2,"#f4f5df");px(58,42,4,2,"#f4f5df");
  px(35,44,5,4,"#35251f");px(61,44,5,4,"#35251f");px(47,47,7,10,"#c78b70");px(45,55,10,3,"#b87960");
  px(35,59,12,5,"#493027");px(53,59,12,5,"#493027");px(45,58,10,5,"#493027");
  px(43,67,14,2,"#985b55");px(42,70,16,2,"#493027");px(30,55,4,2,"#e8b69a");px(66,55,4,2,"#d49a7d");
  px(33,78,14,7,"#e6ece7");px(53,78,14,7,"#e6ece7");
 }else if(id==="saleh"){
  px(8,78,84,22,"#f4f2e9");px(20,73,60,9,"#ffffff");px(39,65,22,16,"#b97e5d");px(24,31,52,38,"#d8a17f");px(19,42,9,20,"#c68e70");px(72,42,9,20,"#c68e70");
  px(20,18,60,24,"#3b2923");px(15,28,12,22,"#3b2923");px(73,27,12,22,"#3b2923");for(let i=0;i<6;i++){px(19+i*10,13,9,10,"#493128");px(22+i*10,10,5,5,"#654638");}
  px(20,5,60,13,"#ffffff");px(27,0,46,9,"#f6f3e9");px(38,-4,24,8,"#ffffff");px(31,43,7,5,"#30251f");px(61,43,7,5,"#30251f");px(45,48,9,10,"#bd8060");px(41,61,18,3,"#8f4f4c");px(38,60,3,2,"#8f4f4c");px(59,60,3,2,"#8f4f4c");px(42,78,16,8,"#d8d8d2");px(47,77,6,8,"#d6b76d");
 }else{
  const sprite=makePixelTownSprite(id,0);
  if(sprite)ctx.drawImage(sprite,15,5,50,50,0,0,100,100);
 }
 ctx.strokeStyle="#6c5944";ctx.lineWidth=2;ctx.strokeRect(1,1,98,98);
 ctx.strokeStyle="#f6e9c9";ctx.lineWidth=1;ctx.strokeRect(4.5,4.5,91,91);
}
function updateTownShop(){
 $("townShopHours").textContent="ساعت کاری: ۰۸:۰۰ تا ۲۰:۰۰ • ساعت بازی: "+String(Math.floor(worldClock/60)).padStart(2,"0")+":"+String(Math.floor(worldClock%60)).padStart(2,"0");
 $("townShopStock").textContent="موجودی بذر: "+Object.values(farmSeedStock).reduce((n,v)=>n+v,0)+" • ظرفیت کوله: "+bagUsed()+"/"+backpackCaps[backpackTier]+" • سکه: "+player.coins;
 if($("naderiStatus"))updateNaderiUI();
 const cropCount=Object.keys(FARM_CROPS).reduce((n,k)=>n+(bag[k]||0),0);const fishCount=(bag.carp||0)+(bag.perch||0)+(bag.trout||0);$("sellFish").disabled=!fishCount;$("sellFish").textContent="فروش ماهی‌ها • موجودی: "+fishCount;
 $("sellCrops").disabled=!cropCount;$("sellCrops").textContent="فروش محصولات برداشت‌شده • موجودی: "+cropCount;
 if(!FARM_CROPS[selectedCrop]||FARM_CROPS[selectedCrop].season!==getFarmSeason()){
  selectedCrop=Object.keys(FARM_CROPS).find(k=>FARM_CROPS[k].season===getFarmSeason())||"carrot";
 }
 $("seedShopList").innerHTML=Object.entries(FARM_CROPS).filter(([,c])=>c.season===getFarmSeason()).map(([k,c])=>{
  const disabled=player.coins<c.seed||!bagCanAdd(1,k,true);
  return '<button type="button" data-seed="'+k+'" class="'+(selectedCrop===k?"selected":"")+'" '+(disabled?'disabled':'')+'><span>'+c.icon+" "+c.name+'</span><small>'+c.seed+" سکه • "+c.days+" روز رشد</small></button>";
 }).join("");
 $("buyBread").hidden=true;$("buyApple").hidden=true;$("eatBread").hidden=true;$("eatApple").hidden=true;
 const crop=FARM_CROPS[selectedCrop];$("buySeeds").hidden=false;configureSeedQuantitySlider(crop);
}
function configureSeedQuantitySlider(crop){
 const slider=$("shopQtySlider"),btn=$("buySeeds");if(!slider||!btn)return;
 let lo=0,hi=crop&&crop.season===getFarmSeason()&&crop.seed>0?Math.floor(player.coins/crop.seed):0;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(bagCanAdd(mid,selectedCrop,true))lo=mid;else hi=mid-1;}
 const max=lo;slider.min="1";slider.max=String(Math.max(1,max));slider.value=String(max?Math.min(Number(slider.value)||1,max):1);slider.disabled=max<1;
 btn.disabled=max<1;btn.textContent=max<1?"🌱 سکه یا فضای کوله کافی نیست":"🌱 خرید بذر";updateSeedQuantityUI();
}
function updateSeedQuantityUI(){
 const slider=$("shopQtySlider"),btn=$("buySeeds"),crop=FARM_CROPS[selectedCrop];if(!slider||!btn)return;
 const qty=Number(slider.value)||1,total=crop?crop.seed*qty:0;
 $("shopQtyText").textContent=slider.disabled?"تعداد: ۰":"تعداد: "+qty+" بسته";
 $("shopItemPrice").textContent=crop?"جمع کل: "+total+" 🪙":"";
 btn.disabled=slider.disabled||!crop||player.coins<total||!bagCanAdd(qty,selectedCrop,true);
 if(!slider.disabled)btn.textContent="🌱 خرید "+qty+" بسته • "+total+" سکه";
}
function consumeTownFood(type){if(!townStock[type]){showToast("از این خوراکی نداری!");return;}if(player.health>=player.maxHealth){showToast("جان تو کامله!");return;}townStock[type]--;player.health=Math.min(player.maxHealth,player.health+(type==="bread"?2:1));updateUI();updateTownShop();saveQuietly();showToast("خوراکی خوردی و جانت بیشتر شد ❤️");}
function buyTownItem(type){const item={bread:{price:8,label:"نان"},seeds:{price:5,label:"بذر"},apple:{price:6,label:"سیب"}}[type];if(!item||player.coins<item.price){showToast("سکه کافی نداری! 🪙");return;}if(type==="seeds"&&!bagCanAdd(1,"carrot",true)){showToast("کوله‌پشتی پره! اول ظرفیتش رو ارتقا بده 🎒");return;}player.coins-=item.price;if(type==="seeds")farmSeedStock.carrot=(farmSeedStock.carrot||0)+1;else townStock[type]++;updateUI();updateTownShop();saveQuietly();showToast(item.label+" خریدی! 🛍️");}
function updateCarpenterUI(){const title=homeLevel===0?"هنوز خانه‌ای نداری":homeLevel===1?"کلبه چوبی":homeLevel===2?"خانه بزرگ":"خانه لوکس";$("carpenterStatus").textContent=title+" • چوب "+bag.wood+" • سنگ "+bag.stone+" • تخته "+bag.plank+" • پارچه "+bag.cloth+" • سکه "+player.coins;$("carpenterBuild").hidden=homeLevel>0;$("carpenterUpgrade").hidden=homeLevel===0||homeLevel>=3;$("carpenterBuild").disabled=bag.wood<12||bag.stone<6;$("carpenterUpgrade").disabled=homeLevel===1?(bag.wood<18||bag.stone<10||player.coins<10):(bag.wood<30||bag.stone<20||player.coins<35);$("furnitureBed").disabled=furnitureOwned.bed||bag.plank<8||bag.cloth<3;$("furnitureTable").disabled=furnitureOwned.table||bag.plank<6||bag.nail<4;$("furnitureChair").disabled=furnitureOwned.chair||bag.plank<4||bag.nail<2;$("furnitureStatus").textContent="وسایل ساخته‌شده: "+Object.entries(furnitureOwned).filter(([k,v])=>v).map(([k])=>({bed:"تخت",table:"میز",chair:"صندلی"}[k])).join("، "||"") ;}
function carpenterBuild(){buildPlayerHome();updateCarpenterUI();}
function carpenterUpgrade(){upgradePlayerHome();updateCarpenterUI();}
function buildFurniture(type){const recipes={bed:{cost:{plank:8,cloth:3},label:"تخت"},table:{cost:{plank:6,nail:4},label:"میز"},chair:{cost:{plank:4,nail:2},label:"صندلی"}};const r=recipes[type];if(!r||furnitureOwned[type])return;if(!Object.entries(r.cost).every(([k,v])=>(bag[k]||0)>=v)){showToast("مصالح کافی نداری");return;}Object.entries(r.cost).forEach(([k,v])=>bag[k]-=v);furnitureOwned[type]=true;updateUI();updateCarpenterUI();saveQuietly();showToast(r.label+" برای خانه ساخته شد! 🪑");}
function upgradeBackpack(){
 const costs=[{coins:3000},{coins:10000}];
 if(backpackTier>=2){showToast("کوله‌پشتی به آخرین سطح رسیده!");return;}
 const cost=costs[backpackTier],missing=[];
 if(player.coins<cost.coins)missing.push((cost.coins-player.coins)+" سکه");

 if(missing.length){showToast("برای ارتقا کم داری: "+missing.join("، "));updateNaderiUI();return;}
 player.coins-=cost.coins;
 backpackTier=Math.min(2,backpackTier+1);updateUI();updateTownShop();updateNaderiUI();saveQuietly();
 showToast("کوله‌پشتی ارتقا پیدا کرد! ظرفیت: "+backpackCaps[backpackTier]+" 🎒");
}
function updateNaderiUI(){
 const costs=[{coins:3000},{coins:10000}],cost=costs[backpackTier],btn=$("backpackUpgrade");
 btn.hidden=backpackTier>=2;
 btn.disabled=!cost||player.coins<cost.coins;
 btn.textContent=backpackTier===0?"🎒 ارتقا به ۲۰ اسلات • ۳۰۰۰ سکه":backpackTier===1?"🎒 ارتقا به ۳۰ اسلات • ۱۰۰۰۰ سکه":"🎒 کوله‌پشتی در بالاترین سطح است";
 $("naderiStatus").textContent="ظرفیت: "+bagUsed()+" / "+backpackCaps[backpackTier]+" اسلات • سکه: "+player.coins+(cost?"\nارتقای بعدی: "+backpackCaps[backpackTier+1]+" اسلات • فقط "+cost.coins+" سکه":"\nکوله‌پشتی به آخرین سطح رسیده است.");
}
function openNaderiShop(){const p=townPeople[townNpcIndex];if(!p||p.id!=="naderi")return;openTownShop();updateNaderiUI();}
function drawLivestockPen(){
 const x=LIVESTOCK_PEN.x-camera.x,y=LIVESTOCK_PEN.y-camera.y;
 if(x<-180||x>viewW+180||y<-150||y>viewH+150)return;
 ctx.fillStyle="rgba(20,18,12,.22)";ctx.fillRect(x-94,y+43,188,13);
 ctx.fillStyle="#765235";ctx.fillRect(x-92,y-46,184,92);ctx.fillStyle="#b18a57";ctx.fillRect(x-87,y-41,174,82);ctx.fillStyle="#5b4029";ctx.fillRect(x-82,y-36,164,72);
 for(let i=0;i<9;i++){const px=x-84+i*21;ctx.fillStyle="#c59b63";ctx.fillRect(px,y-49,5,98);ctx.fillRect(px-2,y-49,9,4);}
 ctx.fillStyle="#d8c18c";ctx.fillRect(x-95,y-57,190,7);ctx.fillStyle="#f2e4c5";ctx.font="bold 12px Tahoma";ctx.textAlign="center";ctx.fillText("جایگاه حیوانات",x,y-68);ctx.textAlign="start";
 for(let i=0;i<livestock.chickens;i++){const cx=x-55+(i%4)*35,cy=y-12+Math.floor(i/4)*26+Math.sin(animTime*3+i)*1.5;ctx.fillStyle="#e9dfc7";ctx.fillRect(cx-8,cy-8,16,13);ctx.fillRect(cx-5,cy-14,11,8);ctx.fillStyle="#d5a94f";ctx.fillRect(cx+4,cy-10,6,4);ctx.fillRect(cx-3,cy+5,2,6);ctx.fillRect(cx+4,cy+5,2,6);ctx.fillStyle="#302a24";ctx.fillRect(cx+2,cy-11,2,2);}
 for(let i=0;i<livestock.cows;i++){const cx=x+12+(i%2)*43,cy=y+8+Math.sin(animTime*2+i)*1.2;ctx.fillStyle="#eee8d9";ctx.fillRect(cx-15,cy-13,30,22);ctx.fillRect(cx+8,cy-20,13,17);ctx.fillStyle="#51453e";ctx.fillRect(cx-10,cy-10,8,7);ctx.fillRect(cx+2,cy-2,8,7);ctx.fillRect(cx+13,cy-14,5,5);ctx.fillStyle="#d7b6a6";ctx.fillRect(cx+17,cy-9,7,5);ctx.fillStyle="#3b3029";ctx.fillRect(cx-11,cy+8,4,8);ctx.fillRect(cx+5,cy+8,4,8);ctx.fillStyle="#2d2925";ctx.fillRect(cx+17,cy-16,2,2);}
}
function drawFarmPlots(){
 for(let plotIndex=0;plotIndex<farmPlots.length;plotIndex++){
  const p=farmPlots[plotIndex];
  const x=p.x-camera.x,y=p.y-camera.y;
  if(x<-90||x>viewW+90||y<-90||y>viewH+90)continue;
  const watered=p.wateredDay===worldDay;
  // selectedFarmPlot is an array index in the existing farming system.
  const selected=plotIndex===selectedFarmPlot;

  // Ground shadow beneath the soil bed.
  ctx.fillStyle="rgba(22,17,12,.30)";
  ctx.beginPath();ctx.ellipse(x+1,y+18,31,9,0,0,Math.PI*2);ctx.fill();

  // Experimental soil texture; preserve a solid base beneath transparent pixels.
  const targetW=56,targetH=37;
  const soilX=x-28,soilY=y-21;
  if(soilImg.complete&&soilImg.naturalWidth>0&&soilImg.naturalHeight>0){
   ctx.fillStyle=watered?"#49372f":"#805638";
   ctx.fillRect(soilX,soilY,targetW,targetH);
   const tileX=Math.floor(p.x/64),tileY=Math.floor(p.y/64);
   let flipX=false,flipY=false;
   if(SOIL_PATTERN_MODE==="mirrorH")flipX=tileX%2!==0;
   else if(SOIL_PATTERN_MODE==="mirrorV")flipY=tileY%2!==0;
   else if(SOIL_PATTERN_MODE==="mirror2x2"){flipX=tileX%2!==0;flipY=tileY%2!==0;}
   const imgW=soilImg.naturalWidth,imgH=soilImg.naturalHeight;
   const targetRatio=targetW/targetH,imgRatio=imgW/imgH;
   let sx=0,sy=0,sw=imgW,sh=imgH;
   if(imgRatio>targetRatio){sw=imgH*targetRatio;sx=(imgW-sw)/2;}
   else{sh=imgW/targetRatio;sy=(imgH-sh)/2;}
   ctx.save();
   ctx.translate(soilX+targetW/2,soilY+targetH/2);
   ctx.scale(flipX?-1:1,flipY?-1:1);
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(soilImg,sx,sy,sw,sh,-targetW/2,-targetH/2,targetW,targetH);
   ctx.restore();
  }else{
   // Exact original procedural soil fallback.
   ctx.fillStyle="#3c291f";ctx.fillRect(x-29,y-18,58,39);
   ctx.fillStyle=watered?"#49372f":"#805638";ctx.fillRect(x-28,y-21,56,37);
   ctx.fillStyle=watered?"#594238":"#956744";ctx.fillRect(x-26,y-21,52,4);
   ctx.fillStyle=watered?"#30231f":"#67432e";ctx.fillRect(x-28,y+12,56,5);
   for(let i=0;i<9;i++){
    const seed=Math.abs((p.x|0)*13+(p.y|0)*7+i*29);
    const fx=x-22+(seed%45),fy=y-14+((seed*11+i*7)%27);
    ctx.fillStyle=watered?(i%2?"rgba(12,20,22,.25)":"rgba(166,207,210,.13)"):(i%2?"rgba(44,27,18,.28)":"rgba(255,220,170,.16)");
    ctx.fillRect(fx,fy,2+(i%3===0?1:0),2);
   }
   for(let row=-1;row<=1;row++){
    const fy=y-10+row*11;
    ctx.fillStyle=watered?"rgba(24,19,18,.45)":"rgba(57,35,24,.55)";
    ctx.fillRect(x-23,fy,46,3);
    ctx.fillStyle=watered?"rgba(178,210,210,.12)":"rgba(226,183,130,.22)";
    ctx.fillRect(x-23,fy,46,1);
   }
  }

  // Keep the original watering overlay above either soil renderer.
  if(watered){
   ctx.fillStyle="rgba(61,139,160,.13)";ctx.fillRect(x-25,y-17,50,29);
   ctx.fillStyle="rgba(206,239,239,.62)";
   ctx.fillRect(x-16,y-12,5,2);ctx.fillRect(x+10,y+3,7,2);ctx.fillRect(x-3,y+8,3,1);
   ctx.fillStyle="rgba(91,171,190,.22)";ctx.fillRect(x-21,y+5,12,2);
  }

  if(p.state==="growing"&&p.crop){
   const c=FARM_CROPS[p.crop];
   if(c){
    const target=Math.max(1,p.harvests>0&&c.regrow?c.regrow:c.days);
    const progress=Math.max(0,Math.min(1,(Number(p.growth)||0)/target));
    const ripe=progress>=1;
    const stage=ripe?4:progress<.34?1:progress<.67?2:3;
    const fruit=c.color||"#d8bf70";
    // Grounding shadow keeps each plant visually attached to its tile.
    ctx.fillStyle="rgba(20,28,17,.28)";
    ctx.beginPath();ctx.ellipse(x,y+1,13,4,0,0,Math.PI*2);ctx.fill();

    // Draw the custom four-stage strawberry sprite when its frame is valid.
    let isStrawberryDrawn=false;
    const berryBox=strawberryBoxes[stage-1];
    if(p.crop==="strawberry"&&strawberryImg.complete&&strawberryImg.naturalWidth>0&&strawberryBoxes.length===4&&berryBox){
     const maxW=56,maxH=64;
     const scale=Math.min(maxW/berryBox.sw,maxH/berryBox.sh);
     const dw=berryBox.sw*scale,dh=berryBox.sh*scale;
     const dx=x-dw/2,dy=y+16-dh;
     ctx.save();
     ctx.imageSmoothingEnabled=false;
     ctx.drawImage(strawberryImg,berryBox.sx,berryBox.sy,berryBox.sw,berryBox.sh,dx,dy,dw,dh);
     ctx.restore();
     isStrawberryDrawn=true;
    }
    if(!isStrawberryDrawn){
    if(stage===1){
     ctx.fillStyle="#397b43";ctx.fillRect(x-2,y-11,4,10);
     ctx.fillStyle="#70ad55";ctx.beginPath();ctx.ellipse(x-5,y-10,5,2,-.45,0,Math.PI*2);ctx.fill();
     ctx.beginPath();ctx.ellipse(x+5,y-13,5,2,.45,0,Math.PI*2);ctx.fill();
     ctx.fillStyle="#b2d47b";ctx.fillRect(x-1,y-14,2,3);
    }else if(stage===2){
     ctx.fillStyle="#28643a";ctx.fillRect(x-3,y-19,6,18);
     ctx.fillStyle="#438e4b";
     ctx.beginPath();ctx.ellipse(x-8,y-14,8,4,-.35,0,Math.PI*2);ctx.fill();
     ctx.beginPath();ctx.ellipse(x+8,y-18,8,4,.35,0,Math.PI*2);ctx.fill();
     ctx.beginPath();ctx.ellipse(x-5,y-23,6,3,-.6,0,Math.PI*2);ctx.fill();
     ctx.beginPath();ctx.ellipse(x+5,y-25,6,3,.6,0,Math.PI*2);ctx.fill();
     ctx.fillStyle="#8fbd62";ctx.fillRect(x-1,y-25,2,4);
    }else{
     // Mature crop canopy; different silhouettes make the growth jump visible.
     ctx.fillStyle="#245b35";ctx.fillRect(x-4,y-25,8,24);
     ctx.fillStyle="#347d42";
     for(let leaf=0;leaf<4;leaf++){
      const ly=y-21+leaf*5;
      ctx.beginPath();ctx.ellipse(x-9,ly,8,3,-.25,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.ellipse(x+9,ly-3,8,3,.25,0,Math.PI*2);ctx.fill();
     }
     ctx.fillStyle="#65a34d";
     ctx.fillRect(x-12,y-19,5,2);ctx.fillRect(x+7,y-25,5,2);ctx.fillRect(x-5,y-29,4,2);
     if(stage===3){
      ctx.fillStyle=fruit;ctx.globalAlpha=.62;
      ctx.fillRect(x-7,y-17,5,5);ctx.fillRect(x+3,y-22,5,5);
      ctx.globalAlpha=1;
     }else{
      // Ripe produce with small highlights; glow is drawn behind the fruit.
      const glow=.5+.5*Math.sin(animTime*3.2+(p.x+p.y)*.013);
      ctx.fillStyle="rgba(255,221,104,"+(glow*.17)+")";
      ctx.beginPath();ctx.arc(x,y-17,19,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=fruit;
      ctx.fillRect(x-10,y-16,8,8);ctx.fillRect(x+3,y-23,8,8);ctx.fillRect(x-3,y-8,7,7);
      ctx.fillStyle="rgba(255,245,211,.72)";
      ctx.fillRect(x-9,y-15,3,3);ctx.fillRect(x+4,y-22,3,3);ctx.fillRect(x-2,y-7,2,2);
     }
    }
    } // end procedural fallback
   }
  }

  if(selected){
   ctx.save();
   ctx.strokeStyle="rgba(255,214,92,.30)";ctx.lineWidth=6;ctx.strokeRect(x-29,y-22,58,40);
   ctx.strokeStyle="#ffd45a";ctx.lineWidth=2;ctx.setLineDash([5,3]);ctx.strokeRect(x-29,y-22,58,40);
   ctx.setLineDash([]);
   ctx.fillStyle="#ffe08a";
   ctx.fillRect(x-31,y-24,5,5);ctx.fillRect(x+26,y-24,5,5);
   ctx.fillRect(x-31,y+16,5,5);ctx.fillRect(x+26,y+16,5,5);
   ctx.beginPath();ctx.moveTo(x,y-31);ctx.lineTo(x-5,y-25);ctx.lineTo(x+5,y-25);ctx.closePath();ctx.fill();
   ctx.restore();
  }
 }
}
function enterShopInterior(type){
 if(!townMode||!["naderi","rezaei"].includes(type))return;
 shopInteriorReturn={x:player.x,y:player.y};shopInteriorType=type;shopInteriorMode=true;
 player.x=320;player.y=360;moveTarget=null;camera.x=(640-viewW)/2;camera.y=(480-viewH)/2;
 $("shopInteriorExitBtn").hidden=false;
 showToast(type==="naderi"?"وارد مغازه آقای نادری شدی 🏪":"وارد کارگاه خانم رضایی شدی 🪚");
}
function exitShopInterior(){
 if(!shopInteriorMode)return;
 shopInteriorMode=false;shopInteriorType=null;moveTarget=null;
 player.x=shopInteriorReturn.x;player.y=shopInteriorReturn.y;
 $("shopInteriorExitBtn").hidden=true;saveQuietly();showToast("به شهر برگشتی 🏘️");
}
function enterRestaurant(){if(!townMode||restaurantMode)return;restaurantReturn={x:player.x,y:player.y};restaurantMode=true;player.x=450;player.y=520;moveTarget=null;camera.x=0;camera.y=0;restaurantWaiter={x:245,y:430,targetX:245,targetY:430,timer:1};$("restaurantExitBtn").hidden=false;playGameSound("pickup");showToast("به رستوران شب صالح خوش اومدی 🌙");}
function leaveRestaurant(){if(!restaurantMode)return;restaurantMode=false;moveTarget=null;player.x=restaurantReturn.x;player.y=restaurantReturn.y+60;$("restaurantExitBtn").hidden=true;$("restaurantPanel").hidden=true;syncXpPanel();saveQuietly();showToast("به شهر سبز برگشتی 🏘️");}
function drawRestaurantInterior(){
 ctx.fillStyle="#17100d";ctx.fillRect(0,0,viewW,viewH);ctx.save();ctx.translate(-camera.x,-camera.y);ctx.fillStyle="#6d4935";ctx.fillRect(0,0,900,650);ctx.fillStyle="#e9c99a";ctx.fillRect(24,22,852,405);
 for(let x=35;x<870;x+=76){ctx.fillStyle="#d7b786";ctx.fillRect(x,28,5,392);}ctx.fillStyle="#523528";ctx.fillRect(24,414,852,14);ctx.fillStyle="#936448";ctx.fillRect(24,428,852,198);
 for(let y=438;y<625;y+=30){ctx.fillStyle="#744b35";ctx.fillRect(24,y,852,2);}for(let x=30;x<875;x+=58){ctx.fillStyle="#80563c";ctx.fillRect(x,428,2,198);}
 ctx.fillStyle="#513628";ctx.fillRect(75,75,145,112);ctx.fillStyle="#243c4c";ctx.fillRect(83,83,129,96);ctx.fillStyle="#e5b96e";ctx.fillRect(105,105,8,8);ctx.fillRect(157,124,5,5);ctx.fillRect(188,94,4,4);
 ctx.fillStyle="#5b3827";ctx.fillRect(675,75,145,112);ctx.fillStyle="#243c4c";ctx.fillRect(683,83,129,96);ctx.fillStyle="#e5b96e";ctx.fillRect(711,111,7,7);ctx.fillRect(760,95,5,5);ctx.fillRect(791,143,4,4);
 [[230,360],[670,360],[450,475]].forEach(([x,y])=>{ctx.fillStyle="#503123";ctx.fillRect(x-54,y-12,22,48);ctx.fillRect(x+32,y-12,22,48);ctx.fillStyle="#8a5636";ctx.beginPath();ctx.ellipse(x,y,55,35,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#d6bd91";ctx.beginPath();ctx.ellipse(x,y-5,52,31,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f5e7c7";ctx.fillRect(x-25,y-9,20,14);ctx.fillRect(x+13,y-9,20,14);ctx.fillStyle="#d58b43";ctx.fillRect(x-3,y-22,6,15);ctx.fillStyle="#ffe5a0";ctx.fillRect(x-2,y-25,4,4);});
 ctx.fillStyle="#553526";ctx.fillRect(300,190,300,86);ctx.fillStyle="#a9774e";ctx.fillRect(288,180,324,18);ctx.fillStyle="#d7b98c";ctx.fillRect(315,202,270,62);ctx.fillStyle="#73452e";ctx.fillRect(330,213,240,42);ctx.fillStyle="#f1d9ad";ctx.font="bold 18px Tahoma";ctx.textAlign="center";ctx.fillText("آشپزخانه صالح",450,238);
 ctx.fillStyle="#29201b";ctx.beginPath();ctx.ellipse(450,171,26,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f4f1e8";ctx.fillRect(426,126,48,48);ctx.fillStyle="#d7d4ca";ctx.fillRect(433,135,34,30);ctx.fillStyle="#c88f70";ctx.fillRect(434,95,32,31);ctx.fillStyle="#3c2a24";ctx.fillRect(432,88,36,13);ctx.fillStyle="#fff";ctx.fillRect(431,76,38,14);ctx.fillRect(437,68,26,12);ctx.fillRect(444,64,13,9);ctx.fillStyle="#3a2a24";ctx.fillRect(440,107,4,4);ctx.fillRect(456,107,4,4);ctx.fillStyle="#9b554d";ctx.fillRect(444,118,12,2);
 ctx.fillStyle="#35251d";ctx.fillRect(55,225,145,112);ctx.strokeStyle="#d8b978";ctx.lineWidth=4;ctx.strokeRect(55,225,145,112);ctx.fillStyle="#f2dfb9";ctx.font="bold 13px Tahoma";ctx.fillText("منوی امشب",127,250);ctx.font="11px Tahoma";ctx.fillText("غذای گرم • چای",127,273);ctx.fillText("آشپزی تازه",127,293);
 ctx.fillStyle="#3c3026";ctx.fillRect(680,230,7,44);ctx.fillRect(732,230,7,44);ctx.strokeStyle="#c4a36b";ctx.lineWidth=3;ctx.beginPath();ctx.arc(683,279,14,0,Math.PI);ctx.arc(735,279,14,0,Math.PI);ctx.stroke();
 const wx=restaurantWaiter.x,wy=restaurantWaiter.y;ctx.fillStyle="rgba(25,18,14,.25)";ctx.beginPath();ctx.ellipse(wx,wy+7,15,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f3f0e8";ctx.fillRect(wx-11,wy-31,22,31);ctx.fillStyle="#242b35";ctx.fillRect(wx-10,wy-3,9,13);ctx.fillRect(wx+2,wy-3,9,13);ctx.fillStyle="#c68f70";ctx.fillRect(wx-9,wy-49,18,18);ctx.fillStyle="#30251f";ctx.fillRect(wx-10,wy-51,20,7);ctx.fillStyle="#222";ctx.fillRect(wx-5,wy-41,3,3);ctx.fillRect(wx+3,wy-41,3,3);ctx.fillStyle="#d6b66c";ctx.fillRect(wx-3,wy-30,6,7);ctx.fillStyle="#fff1cc";ctx.font="bold 11px Tahoma";ctx.fillText("گارسون",wx,wy-57);
 ctx.fillStyle="#42291f";ctx.fillRect(405,575,90,55);ctx.fillStyle="#9b6841";ctx.fillRect(411,580,78,48);ctx.fillStyle="#f2d08a";ctx.beginPath();ctx.arc(478,604,4,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff0cf";ctx.font="bold 13px Tahoma";ctx.fillText("خروج",450,619);ctx.fillStyle="#fff1cf";ctx.font="bold 12px Tahoma";ctx.fillText("برای سفارش روی صالح بزن",450,34);ctx.textAlign="start";ctx.restore();
}
function openRestaurantUI(){if(!restaurantMode)return;$("restaurantPanel").hidden=false;drawShopPortrait("saleh","restaurantPortrait");restaurantSelectedItem=null;$("restaurantDialogue").textContent="سلام! من صالحم. غذای تازه و گرم چی میل داری؟";$("restaurantItemList").innerHTML="";
 RESTAURANT_MENU.forEach(item=>{const div=document.createElement("button");div.type="button";div.className="restaurant-item";div.innerHTML='<span class="restaurant-item-icon">'+item.icon+'</span><span class="restaurant-item-name">'+item.name+'</span><b>'+item.price+' 🪙</b>';div.addEventListener("click",()=>{restaurantSelectedItem=item;document.querySelectorAll("#restaurantItemList .restaurant-item").forEach(el=>el.classList.toggle("selected",el===div));$("restaurantItemDetails").innerHTML="<b>"+item.icon+" "+item.name+"</b><span>"+item.desc+"</span>";$("restaurantItemPrice").textContent="قیمت: "+item.price+" 🪙";refreshRestaurantBuyButton();});$("restaurantItemList").appendChild(div);});
 $("restaurantItemDetails").innerHTML='<p class="empty-detail">برای دیدن جزئیات، یک غذا انتخاب کن.</p>';$("restaurantItemPrice").textContent="";refreshRestaurantBuyButton();syncXpPanel();}
function refreshRestaurantBuyButton(){const btn=$("restaurantBuyBtn"),item=restaurantSelectedItem;btn.disabled=!item||player.coins<item.price;btn.textContent=!item?"انتخاب غذا":player.coins<item.price?"سکه کافی نیست":"سفارش غذا";}
function buyRestaurantFood(){const item=restaurantSelectedItem;if(!item||player.coins<item.price){refreshRestaurantBuyButton();return;}player.coins-=item.price;player.energy=Math.min(player.maxEnergy,player.energy+item.energy);if(item.health)player.health=Math.min(player.maxHealth,player.health+item.health);if(item.attack)restaurantBuffs.attack=Math.max(restaurantBuffs.attack,item.attack);if(item.speed)restaurantBuffs.speed=Math.max(restaurantBuffs.speed,item.speed);playGameSound("pickup");updateUI();saveQuietly();refreshRestaurantBuyButton();$("restaurantDialogue").textContent="نوش جان! امیدوارم انرژی تازه‌ای گرفته باشی 🍽️";showToast(item.name+" سفارش داده شد!");}
function drawShopInterior(){
 const wood=shopInteriorType==="naderi";ctx.fillStyle="#17100c";ctx.fillRect(0,0,viewW,viewH);ctx.save();ctx.translate(-camera.x,-camera.y);ctx.imageSmoothingEnabled=false;
 ctx.fillStyle=wood?"#ead9b7":"#654632";ctx.fillRect(0,0,640,480);ctx.fillStyle=wood?"#f3e6c9":"#76543d";ctx.fillRect(18,18,604,300);
 for(let x=28;x<620;x+=74){ctx.fillStyle=wood?"#ddc79f":"#513728";ctx.fillRect(x,22,5,292);}
 ctx.fillStyle=wood?"#76513a":"#38251d";ctx.fillRect(18,314,604,148);for(let y=324;y<460;y+=25){ctx.fillStyle=wood?"#a87950":"#63432f";ctx.fillRect(20,y,600,2);}for(let x=28;x<620;x+=54){ctx.fillStyle=wood?"#875d40":"#4b3023";ctx.fillRect(x,316,2,144);}
 if(wood){ctx.fillStyle="#4a2e21";ctx.fillRect(54,54,532,112);for(const y of [108,160]){ctx.fillStyle="#8a5b38";ctx.fillRect(60,y,520,8);}const colors=["#d96e55","#7d9b67","#6d91b5","#d6a64f","#9874a8"];for(let row=0;row<2;row++)for(let i=0;i<9;i++){const x=72+i*57,yy=65+row*52;ctx.fillStyle="#f4e6c8";ctx.fillRect(x+5,yy,19,5);ctx.fillStyle=colors[(i+row*2)%colors.length];ctx.fillRect(x+2,yy+5,25,30);ctx.fillStyle="rgba(255,255,255,.45)";ctx.fillRect(x+6,yy+9,4,12);}ctx.fillStyle="#7a2d26";ctx.fillRect(220,370,200,65);ctx.strokeStyle="#e7c779";ctx.lineWidth=3;ctx.strokeRect(226,376,188,53);}
 else{ctx.fillStyle="#34241b";ctx.fillRect(48,48,544,118);ctx.fillStyle="#9c7957";ctx.fillRect(60,58,520,98);for(let x=72;x<570;x+=20)for(let y=68;y<150;y+=20){ctx.fillStyle="#654631";ctx.fillRect(x,y,3,3);}ctx.fillStyle="#aab5b8";ctx.fillRect(150,76,7,66);ctx.fillRect(130,76,48,10);ctx.fillStyle="#7a5034";ctx.fillRect(260,72,9,76);ctx.fillStyle="#aab5b8";ctx.fillRect(242,72,46,10);ctx.fillStyle="#315d42";ctx.fillRect(420,66,120,82);ctx.strokeStyle="#c7a77b";ctx.lineWidth=4;ctx.strokeRect(420,66,120,82);ctx.fillStyle="#f1e4c5";ctx.fillRect(434,82,34,3);ctx.fillRect(474,100,48,3);ctx.fillRect(438,124,62,3);for(let row=0;row<2;row++)for(let i=0;i<4-row;i++){const x=62+i*30,y=280-row*20;ctx.fillStyle="#98633e";ctx.fillRect(x,y,48,17);ctx.fillStyle="#d1a174";ctx.fillRect(x,y,48,4);ctx.fillStyle="#5a3827";ctx.beginPath();ctx.arc(x+24,y+9,5,0,Math.PI*2);ctx.fill();}}
 const id=wood?"naderi":"rezaei",sprite=getTownSpriteFrames(id)[0];ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,280,112,80,112);ctx.restore();ctx.fillStyle=wood?"#493027":"#fff0d8";ctx.font="bold 14px Tahoma";ctx.textAlign="center";ctx.fillText(wood?"آقای نادری":"خانم رضایی",320,104);
 ctx.fillStyle=wood?"#553526":"#493126";ctx.fillRect(78,210,484,58);ctx.fillStyle=wood?"#bd8a5b":"#a87950";ctx.fillRect(72,204,496,14);ctx.fillStyle="#2d211b";ctx.fillRect(250,224,140,30);ctx.fillStyle="#d7b98c";ctx.fillRect(258,229,124,19);
 ctx.fillStyle="#38241b";ctx.fillRect(276,426,88,54);ctx.fillStyle="#d4b47a";ctx.fillRect(284,434,72,46);ctx.fillStyle="#fff0cf";ctx.font="bold 12px Tahoma";ctx.fillText("🚪 خروج",320,466);ctx.fillStyle="#fff4dc";ctx.font="bold 12px Tahoma";ctx.fillText("برای تعامل روی فروشنده بزن",320,36);ctx.textAlign="start";ctx.restore();
}
const TOWN72_SCALE=2,TOWN72_ORIGIN={x:720,y:600};
const TOWN72_META={
 building:{w:136,h:214,base:[68,208],windows:[[18,156,20,28],[96,156,20,28],[16,107,16,22],[102,107,16,22]]},
 tree_plane_a:{w:120,h:140,base:[60,134]},tree_plane_b:{w:120,h:140,base:[60,134]},
 tree_plane_a_autumn:{w:120,h:140,base:[60,134]},tree_plane_b_autumn:{w:120,h:140,base:[60,134]},
 cypress:{w:26,h:88,base:[13,86]},pomegranate:{w:44,h:52,base:[22,49]},
 fountain:{w:120,h:104,cx:60,cy:46,water_frames:6},
 pedestal:{w:54,h:96,cx:27,base:92,top:17,bowl1:[27,62,21],bowl2:[27,38,14]},
 bench:{w:44,h:30,base:[22,28]},lantern:{w:22,h:72,base:[11,70],glow:[11,22]},
 pot_clay_geranium:{w:20,h:26,base:[10,24]},pot_clay_marigold:{w:20,h:26,base:[10,24]},
 pot_blue_herb:{w:20,h:26,base:[10,24]},pot_white_rose:{w:20,h:26,base:[10,24]},dove:{w:14,h:12,frames:3}
};
const town72Images={};let town72Loaded=0,town72Failed=0,town72Ready=false;
const town72Source=window.TOWN72_ASSETS||{},town72Names=Object.keys(town72Source);
town72Names.forEach(name=>{const im=new Image();town72Images[name]=im;im.onload=()=>{town72Loaded++;if(town72Loaded+town72Failed===town72Names.length)town72Ready=town72Failed===0;};im.onerror=()=>{town72Failed++;if(town72Loaded+town72Failed===town72Names.length)town72Ready=false;};im.src=town72Source[name];});
const TOWN72_OBJECTS=[
 {k:"building_a",m:"building",bx:118,by:205},
 {k:"tree_plane_a",m:"tree_plane_a",bx:392,by:212,tree:true},
 {k:"tree_plane_b",m:"tree_plane_b",bx:60,by:372,tree:true},
 {k:"cypress",m:"cypress",bx:22,by:212},{k:"cypress",m:"cypress",bx:452,by:230},
 {k:"pomegranate",m:"pomegranate",bx:436,by:336},
 {k:"bench",m:"bench",bx:176,by:332},{k:"bench",m:"bench",bx:304,by:332},
 {k:"lantern",m:"lantern",bx:146,by:306,lamp:true},{k:"lantern",m:"lantern",bx:334,by:306,lamp:true},
 {k:"pot_clay_geranium",m:"pot_clay_geranium",bx:92,by:244},{k:"pot_clay_marigold",m:"pot_clay_marigold",bx:146,by:244},
 {k:"pot_blue_herb",m:"pot_blue_herb",bx:276,by:282},{k:"pot_white_rose",m:"pot_white_rose",bx:204,by:282}
].map(o=>{const b=TOWN72_META[o.m].base;return {...o,ox:o.bx-b[0],oy:o.by-b[1]};});
const TOWN72_FX=240,TOWN72_FY=230;
function town72Draw(name,x,y,w,h){const im=town72Images[name];if(im&&im.complete&&im.naturalWidth)ctx.drawImage(im,x-camera.x,y-camera.y,w,h);}
function drawTown72CentralSquare(){
 if(!town72Ready)return;
 const ox=TOWN72_ORIGIN.x,oy=TOWN72_ORIGIN.y,S=TOWN72_SCALE;
 ctx.save();ctx.imageSmoothingEnabled=false;
 // The supplied Stage 72 ground is the plaza base; the existing town map remains around it.
 town72Draw("ground",ox,oy,480*S,400*S);
 const fx=ox+(TOWN72_FX-60)*S,fy=oy+(TOWN72_FY-46)*S;
 town72Draw("fountain_basin_shadow",fx,fy,120*S,104*S);
 town72Draw("fountain_pedestal_shadow",ox+(TOWN72_FX-27)*S,oy+(TOWN72_FY+6-92)*S,54*S,96*S);
 const water=town72Images.fountain_water;
 if(water&&water.complete&&water.naturalWidth){const fr=Math.floor(animTime*6)%6;ctx.drawImage(water,fr*120,0,120,104,fx-camera.x,fy-camera.y,120*S,104*S);}
 const drawables=TOWN72_OBJECTS.map(o=>({y:oy+o.by*S,draw:()=>{
   const key=o.tree?o.k:(o.lamp?((worldClock>=1080||worldClock<360)?"lantern_on":"lantern_off"):o.k);
   const shadow=o.tree?o.k+"_shadow":(o.lamp?"lantern_shadow":o.k+"_shadow");
   const meta=TOWN72_META[o.m],x=ox+o.ox*S,y=oy+o.oy*S;
   town72Draw(shadow,x,y,meta.w*S,meta.h*S);
   town72Draw(key,x,y,meta.w*S,meta.h*S);
 }}));
 drawables.push({y:oy+(TOWN72_FY+34)*S,draw:()=>{
   town72Draw("fountain_basin",fx,fy,120*S,104*S);
   town72Draw("fountain_pedestal",ox+(TOWN72_FX-27)*S,oy+(TOWN72_FY+6-92)*S,54*S,96*S);
   // A restrained fountain spray, animated without a second game loop.
   for(let i=0;i<7;i++){const phase=animTime*7+i*1.7,px=ox+TOWN72_FX*S+Math.sin(phase)*10,py=oy+(TOWN72_FY-78+Math.abs(Math.sin(phase*.7))*7)*S;ctx.fillStyle=i%2?"#d9fbff":"#ffffff";ctx.fillRect(Math.round(px-camera.x),Math.round(py-camera.y),2,4);}
 }});
 // Three tiny doves use the original three-frame sheet.
 for(let i=0;i<3;i++){const dx=ox+(170+i*55)*S+Math.sin(animTime*.55+i)*10,dy=oy+(284+i%2*8)*S;drawables.push({y:dy,draw:()=>{const im=town72Images.dove;if(!im||!im.complete||!im.naturalWidth)return;const fr=Math.floor(animTime*5+i)%3;ctx.drawImage(im,fr*14,0,14,12,dx-camera.x,dy-camera.y,28,24);}});}
 drawables.sort((a,b)=>a.y-b.y);for(const d of drawables)d.draw();
 // Small night glows are attached to the actual Stage 72 lantern positions.
 if(worldClock>=1080||worldClock<360){
   ctx.save();ctx.globalCompositeOperation="lighter";
   for(const o of TOWN72_OBJECTS.filter(v=>v.lamp)){const gx=ox+(o.bx+0)*S,gy=oy+(o.by-48)*S;const grad=ctx.createRadialGradient(gx-camera.x,gy-camera.y,2,gx-camera.x,gy-camera.y,62);grad.addColorStop(0,"rgba(255,218,140,.28)");grad.addColorStop(1,"rgba(255,218,140,0)");ctx.fillStyle=grad;ctx.fillRect(gx-camera.x-62,gy-camera.y-62,124,124);}
   ctx.restore();
 }
 // Seasonal leaf motes are capped and deterministic.
 for(let i=0;i<12;i++){const t=animTime*.24+i*19.7,px=ox+(60+((i*47+Math.sin(t)*9)%350))*S,py=oy+(100+((i*31+t*8)%270))*S;ctx.fillStyle="#b5d982";ctx.globalAlpha=.55;ctx.fillRect(Math.round(px-camera.x),Math.round(py-camera.y),3,2);}
 ctx.globalAlpha=1;ctx.restore();
}

function drawTown(){drawTownLegacy();drawTown72CentralSquare();}

function drawTownLegacy(){
  const tile=40;
  // Soft green meadow base with deterministic pixel-art grass texture.
  ctx.fillStyle="#6e9e5a";ctx.fillRect(0,0,viewW,viewH);
  const sx=Math.floor(camera.x/tile),sy=Math.floor(camera.y/tile);
  const ex=Math.ceil((camera.x+viewW)/tile),ey=Math.ceil((camera.y+viewH)/tile);
  for(let gy=sy;gy<=ey;gy++)for(let gx=sx;gx<=ex;gx++){
    const n=Math.abs((gx*13+gy*7+gx*gy*3)%9);
    ctx.fillStyle=n<3?"#77a863":n<6?"#6e9e5a":"#659555";
    const x=gx*tile-camera.x,y=gy*tile-camera.y;
    ctx.fillRect(x,y,tile+1,tile+1);
    if(n===1||n===5){ctx.fillStyle="#8bb873";ctx.fillRect(x+8,y+11,5,2);ctx.fillRect(x+27,y+29,4,2);}
    if(n===3){ctx.fillStyle="#547f49";ctx.fillRect(x+18,y+8,2,5);ctx.fillRect(x+21,y+12,3,2);}
  }

  // Main north-south cobblestone avenue, aligned with the southern forest gate.
  const roadLeft=1050-camera.x,roadTop=0-camera.y,roadW=300;
  ctx.fillStyle="#9b8973";ctx.fillRect(roadLeft,roadTop,roadW,TOWN.h);
  for(let y=Math.max(0,Math.floor(camera.y/40)*40);y<Math.min(TOWN.h,camera.y+viewH+40);y+=40){
    for(let x=1050;x<1350;x+=40){
      const tx=x-camera.x,ty=y-camera.y;
      ctx.fillStyle=((x/40+y/40)%2)?"#b3a18c":"#aa987f";
      ctx.fillRect(tx+2,ty+2,36,36);
      ctx.strokeStyle="#8c7a65";ctx.lineWidth=1;ctx.strokeRect(tx+1,ty+1,38,38);
      ctx.fillStyle="#c7b69e";ctx.fillRect(tx+7,ty+7,10,2);
    }
  }

  // A calm side lane serves the homes on the western side.
  ctx.fillStyle="#927e68";ctx.fillRect(300-camera.x,790-camera.y,690,100);
  for(let y=790;y<890;y+=34)for(let x=300;x<990;x+=42){
    const tx=x-camera.x,ty=y-camera.y;
    ctx.fillStyle=((x+y)%3)?"#b7a38a":"#a9957c";
    ctx.fillRect(tx+2,ty+2,38,30);
    ctx.strokeStyle="#89755f";ctx.lineWidth=1;ctx.strokeRect(tx+2,ty+2,38,30);
  }

  // Central paved plaza and its fountain.
  const plazaX=1200-camera.x,plazaY=1000-camera.y;
  ctx.fillStyle="#8e7b65";ctx.beginPath();ctx.arc(plazaX,plazaY,232,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#c2b09b";ctx.beginPath();ctx.arc(plazaX,plazaY,220,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#d4c4b1";ctx.beginPath();ctx.arc(plazaX,plazaY,202,0,Math.PI*2);ctx.fill();
  for(let a=0;a<Math.PI*2;a+=Math.PI/8){
    ctx.strokeStyle="#b6a58f";ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(plazaX+Math.cos(a)*145,plazaY+Math.sin(a)*145);
    ctx.lineTo(plazaX+Math.cos(a)*194,plazaY+Math.sin(a)*194);ctx.stroke();
  }
  const pulse=Math.sin(animTime*2.5);
  ctx.fillStyle="#76634c";ctx.beginPath();ctx.ellipse(plazaX,plazaY+9,82,60,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#cfd8dc";ctx.beginPath();ctx.ellipse(plazaX,plazaY,76,55,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#4fc3f7";ctx.beginPath();ctx.ellipse(plazaX,plazaY-3,64,44,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#b3e5fc";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(plazaX,plazaY-4,42+Math.sin(animTime*2)*5,25+Math.cos(animTime*2)*3,0,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle="#e0e0e0";ctx.fillRect(plazaX-13,plazaY-14,26,36);
  ctx.fillStyle="#607d8b";ctx.fillRect(plazaX-20,plazaY-21,40,8);
  ctx.strokeStyle="#e1f5fe";ctx.lineWidth=4;ctx.beginPath();
  ctx.moveTo(plazaX,plazaY-20);ctx.quadraticCurveTo(plazaX-9,plazaY-48+pulse*4,plazaX,plazaY-66);
  ctx.quadraticCurveTo(plazaX+9,plazaY-48-pulse*4,plazaX,plazaY-20);ctx.stroke();
  ctx.fillStyle="#d9f5ff";ctx.fillRect(plazaX-3,plazaY-73+Math.sin(animTime*5)*3,6,7);

  // Small garden pockets around the residential lane and outer road.
  [[70,170,220,170],[1450,130,300,210],[70,1080,250,300],[1510,1120,250,300],[470,120,500,110]].forEach((g,idx)=>{
    ctx.fillStyle=idx%2?"#72985b":"#789f60";ctx.fillRect(g[0]-camera.x,g[1]-camera.y,g[2],g[3]);
    for(let i=0;i<22;i++){const px=g[0]+(i*47)%g[2],py=g[1]+(i*31)%g[3];ctx.fillStyle=i%2?"#8dbb70":"#628d50";ctx.fillRect(px-camera.x,py-camera.y,7,4);}
  });

  // Residential quarter, shops and the small guard post.
  drawTownBuilding(450,550,"خانه مینا و حنا","#a65343","home");
  drawTownBuilding(350,950,"خانه ناهید","#b77c4c","home");
  drawTownBuilding(750,600,"خانه قدیمی","#6d8b61","home");
  drawTownBuilding(1850,500,"فروشگاه نادری","#b86d3c","shop");
  drawTownBuilding(1850,850,"کارگاه رضایی","#4b8b50","shop");
  drawTownBuilding(700,1300,"رستوران شب","#c63f32","shop");
  const rX=700-camera.x,rY=1300-camera.y;ctx.fillStyle="#ffca55";ctx.beginPath();ctx.arc(rX,rY-86,14,0,Math.PI*2);ctx.fill();ctx.fillStyle="#5b261d";ctx.font="bold 9px Tahoma";ctx.textAlign="center";ctx.fillText("۱۸-۲۴",rX,rY-83);ctx.textAlign="start";
  drawTownBuilding(1500,1400,"اتاق نگهبانی","#637e78","guard");

  // Benches, flower pots, trees and lamps are kept in world coordinates.
  [[900,900],[1500,1100],[780,1120],[1450,760]].forEach(p=>drawBench(p[0]-camera.x,p[1]-camera.y));
  [[420,690],[610,690],[320,1080],[1820,630],[1880,980],[1460,1450]].forEach((p,i)=>drawFlowerPot(p[0]-camera.x,p[1]-camera.y,i));
  [[300,300],[800,300],[1600,300],[2100,300],[300,1200],[800,1200],[1800,1300],[2100,1300],[700,1500],[1650,1600]].forEach((p,i)=>drawTownTree(p[0]-camera.x,p[1]-camera.y,i));
  [[1100,600],[1300,600],[1100,1400],[1300,1400],[1550,700],[1550,1050]].forEach(p=>drawTownLamp(p[0]-camera.x,p[1]-camera.y));

  // Southern forest gate and the town name sign.
  const gx=1200-camera.x,gy=1700-camera.y;
  ctx.fillStyle="#5e4029";ctx.fillRect(gx-66,gy-92,12,108);ctx.fillRect(gx+54,gy-92,12,108);ctx.fillRect(gx-66,gy-92,132,12);
  ctx.fillStyle="#9b673d";ctx.fillRect(gx-48,gy-78,96,55);
  ctx.strokeStyle="#e7c98d";ctx.lineWidth=3;ctx.strokeRect(gx-48,gy-78,96,55);
  ctx.fillStyle="#fff0cb";ctx.font="bold 13px Tahoma";ctx.textAlign="center";ctx.fillText("جنگل",gx,gy-45);
  ctx.fillStyle="#f5e7c6";ctx.font="bold 17px Tahoma";ctx.fillText("شهر سبز",gx,gy-110);

  ctx.textAlign="start";
}
function drawTownTree(x,y,i){
 ctx.fillStyle="rgba(32,37,24,.28)";ctx.beginPath();ctx.ellipse(x+3,y+12,29,8,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#5a3b2b";ctx.fillRect(x-6,y-6,12,43);ctx.fillStyle="#8b6140";ctx.fillRect(x-2,y-3,3,32);
 ctx.fillStyle="#214c32";ctx.beginPath();ctx.moveTo(x-34,y-7);ctx.lineTo(x-30,y-32);ctx.lineTo(x-15,y-48);ctx.lineTo(x+4,y-55);ctx.lineTo(x+27,y-39);ctx.lineTo(x+35,y-16);ctx.lineTo(x+22,y+1);ctx.lineTo(x-23,y+2);ctx.closePath();ctx.fill();
 ctx.fillStyle=i%2?"#347344":"#3f8149";ctx.beginPath();ctx.moveTo(x-27,y-13);ctx.lineTo(x-23,y-35);ctx.lineTo(x-7,y-49);ctx.lineTo(x+13,y-46);ctx.lineTo(x+28,y-26);ctx.lineTo(x+21,y-7);ctx.lineTo(x-19,y-5);ctx.closePath();ctx.fill();
 ctx.fillStyle="#5a9850";ctx.fillRect(x-19,y-34,9,5);ctx.fillRect(x-3,y-47,9,4);ctx.fillRect(x+13,y-36,8,5);ctx.fillRect(x+1,y-20,11,4);
 ctx.fillStyle="#91b96a";ctx.fillRect(x-12,y-42,5,3);ctx.fillRect(x+7,y-31,4,3);ctx.fillRect(x+20,y-22,4,3);
 ctx.fillStyle="#d3b96d";if(i%3===0){ctx.fillRect(x-19,y-18,4,4);ctx.fillRect(x+17,y-42,4,4);}
}
function drawFlowerPot(x,y,i){
  ctx.fillStyle="#9c583e";ctx.fillRect(x-8,y-2,16,10);ctx.fillStyle="#c57b51";ctx.fillRect(x-10,y-5,20,4);
  const colors=["#f0c36e","#df7890","#f5e6b4","#b9a0df"];ctx.fillStyle="#477d43";ctx.fillRect(x-2,y-14,3,12);ctx.fillRect(x+3,y-12,3,10);ctx.fillStyle=colors[i%colors.length];ctx.fillRect(x-5,y-18,7,7);ctx.fillRect(x+1,y-16,7,7);
}
function drawBench(x,y){
  ctx.fillStyle="#61452f";ctx.fillRect(x-25,y-3,50,7);ctx.fillStyle="#a16b42";ctx.fillRect(x-25,y-12,50,9);ctx.fillRect(x-20,y+4,5,10);ctx.fillRect(x+15,y+4,5,10);
}
function drawTownLamp(x,y){
 const night=worldClock>=1080||worldClock<360;
 if(night){
  const glow=ctx.createRadialGradient(x,y-28,3,x,y-28,58);
  glow.addColorStop(0,"rgba(255,226,151,.32)");glow.addColorStop(1,"rgba(255,207,112,0)");
  ctx.fillStyle=glow;ctx.fillRect(x-60,y-88,120,120);
 }
 ctx.fillStyle="#393b36";ctx.fillRect(x-3,y-32,6,43);ctx.fillStyle="#766047";ctx.fillRect(x-5,y-33,10,3);
 ctx.fillStyle="#4a4237";ctx.fillRect(x-13,y-44,26,7);ctx.fillRect(x-10,y-48,20,5);
 ctx.fillStyle=night?"#ffe39a":"#b8a57b";ctx.fillRect(x-7,y-39,14,13);
 ctx.fillStyle=night?"#fff4c8":"#d4c6a1";ctx.fillRect(x-4,y-37,8,9);
 ctx.fillStyle="#5b4b38";ctx.fillRect(x-15,y-46,30,3);ctx.fillRect(x-2,y-51,4,5);
}
function drawTownBuilding(x,y,label,roof,kind){
  const sx=x-camera.x,sy=y-camera.y;
  // cast shadow and foundation
  ctx.fillStyle="#746049";ctx.fillRect(sx-91,sy+6,182,112);
  ctx.fillStyle="#d4c09a";ctx.fillRect(sx-86,sy-2,172,108);
  ctx.fillStyle="#b98f68";ctx.fillRect(sx-86,sy+91,172,17);
  // textured plaster wall
  ctx.fillStyle=kind==="guard"?"#b5b59c":kind==="shop"?"#dfc18e":"#e5d0a8";ctx.fillRect(sx-80,sy+4,160,88);
  ctx.fillStyle="#f0dfbd";ctx.fillRect(sx-74,sy+10,148,76);
  for(let i=0;i<9;i++){ctx.fillStyle="#c8b38d";ctx.fillRect(sx-68+i*16,sy+16+(i%3)*17,4,2);}
  // deep tiled roof with eaves
  ctx.fillStyle="#704431";ctx.beginPath();ctx.moveTo(sx-98,sy+7);ctx.lineTo(sx,sy-62);ctx.lineTo(sx+98,sy+7);ctx.lineTo(sx+89,sy+16);ctx.lineTo(sx,sy-47);ctx.lineTo(sx-89,sy+16);ctx.closePath();ctx.fill();
  ctx.fillStyle=roof;ctx.beginPath();ctx.moveTo(sx-92,sy+3);ctx.lineTo(sx,sy-57);ctx.lineTo(sx+92,sy+3);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#e3a16e";ctx.lineWidth=2;for(let row=0;row<4;row++){const yy=sy-37+row*11;ctx.beginPath();ctx.moveTo(sx-65+row*20,yy);ctx.lineTo(sx+65-row*20,yy);ctx.stroke();}
  // wooden door with frame and handle
  ctx.fillStyle="#75472f";ctx.fillRect(sx-17,sy+42,34,54);ctx.fillStyle="#9b6841";ctx.fillRect(sx-13,sy+46,26,48);ctx.fillStyle="#e7c98a";ctx.fillRect(sx+7,sy+68,3,4);
  // blue glass windows, frames and crossbars
  [-57,35].forEach(wx=>{ctx.fillStyle="#80583c";ctx.fillRect(sx+wx-15,sy+27,30,30);ctx.fillStyle=(worldClock>=1080||worldClock<360)?"#e6b86e":"#80b8bb";ctx.fillRect(sx+wx-11,sy+31,22,22);ctx.fillStyle=(worldClock>=1080||worldClock<360)?"#fff0b6":"#c7e2d7";ctx.fillRect(sx+wx-9,sy+33,7,7);ctx.fillStyle="#f1dfb5";ctx.fillRect(sx+wx-1,sy+31,3,22);ctx.fillRect(sx+wx-11,sy+41,22,3);});
  // shop awning and signage
  if(kind==="shop"||kind==="bakery"){
    ctx.fillStyle=kind==="shop"?"#d85f4c":"#e6bd68";ctx.fillRect(sx-78,sy+4,156,17);
    for(let i=0;i<8;i++){ctx.fillStyle=i%2?"#f3e2bd":"#fff1d0";ctx.fillRect(sx-78+i*19.5,sy+4,9,17);}
    ctx.fillStyle="#744a32";ctx.fillRect(sx-54,sy-17,108,22);ctx.strokeStyle="#edce91";ctx.lineWidth=2;ctx.strokeRect(sx-54,sy-17,108,22);
    ctx.fillStyle="#fff0cf";ctx.font="bold 12px Tahoma";ctx.textAlign="center";ctx.fillText(label,sx,sy-2);ctx.textAlign="start";
    if(kind==="bakery"){ctx.fillStyle="#d69a48";ctx.beginPath();ctx.arc(sx+55,sy+72,9,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f4d28c";ctx.fillRect(sx+47,sy+70,17,4);}
  }else{
    ctx.fillStyle="#754b34";ctx.fillRect(sx-52,sy-17,104,21);ctx.strokeStyle="#e5c995";ctx.lineWidth=2;ctx.strokeRect(sx-52,sy-17,104,21);ctx.fillStyle="#fff0cf";ctx.font="bold 11px Tahoma";ctx.textAlign="center";ctx.fillText(label,sx,sy-2);ctx.textAlign="start";
  }
  // small clay pots and step
  ctx.fillStyle="#70412f";ctx.fillRect(sx-31,sy+95,14,10);ctx.fillRect(sx+19,sy+95,14,10);ctx.fillStyle="#c17a53";ctx.fillRect(sx-30,sy+93,12,8);ctx.fillRect(sx+20,sy+93,12,8);ctx.fillStyle="#356c40";ctx.fillRect(sx-27,sy+83,3,12);ctx.fillRect(sx-23,sy+86,4,9);ctx.fillRect(sx+23,sy+83,3,12);ctx.fillRect(sx+27,sy+86,4,9);ctx.fillStyle="#80a85b";ctx.fillRect(sx-28,sy+82,4,3);ctx.fillRect(sx+24,sy+82,4,3);
}const townSpriteCache = {};
function makePixelTownSpriteFront(id, frame) {
 const c=document.createElement("canvas");c.width=80;c.height=112;
 const g=c.getContext("2d");
 const mina=id==="mina",hana=id==="hana",nahid=id==="nahid",rezaei=id==="rezaei",saeed=id==="saeed",naderi=id==="naderi";
 const walk=frame===1?-2:frame===2?2:0;
 const skin="#e9b99c",skinHi="#f7d4bb",skinShade="#c98f78";
 const hair=mina?"#65402f":hana?"#29232d":nahid?"#673b40":rezaei?"#74483a":"#302b2b";
 const hairHi=mina?"#a36c49":hana?"#62515f":nahid?"#98605d":rezaei?"#a87958":"#64504a";
 const top=mina?"#d94f91":hana?"#347fb6":nahid?"#9b3e60":rezaei?"#4b8b50":saeed?"#33465b":"#52677a";
 const topHi=mina?"#f58bb5":hana?"#79b8dc":nahid?"#d27c91":rezaei?"#8fbd79":saeed?"#8294a5":"#8da1ad";
 const topShade=mina?"#9f376b":hana?"#205b89":nahid?"#642b43":rezaei?"#315f3a":saeed?"#202d3a":"#354b5b";
 const bottom=saeed||naderi?"#3c4148":mina||nahid?"#403447":rezaei?"#5b4635":"#d0d1d8";
 const boot="#292b32";
 const px=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
 // Ground shadow, boots and separated legs.
 g.fillStyle="rgba(26,24,23,.25)";g.beginPath();g.ellipse(40,103,17,4,0,0,Math.PI*2);g.fill();
 px(27,84+walk,9,13,bottom);px(44,84-walk,9,13,bottom);
 px(25,96+walk,13,6,boot);px(43,96-walk,14,6,boot);
 px(27,97+walk,7,2,"#77706a");px(45,97-walk,8,2,"#77706a");
 // Back hair and long side locks for the sisters; short hair for Saeed.
 if(!saeed&&!naderi){
  px(19,13,42,39,hair);px(15,27,8,43,hair);px(57,27,8,43,hair);
  px(17,54,8,19,hair);px(55,53,8,20,hair);
  px(22,16,12,4,hairHi);px(43,14,12,3,hairHi);
 }else{
  px(22,17,36,26,hair);px(19,25,5,16,hair);px(56,25,5,15,hair);
 }
 // Outfit silhouette: shaped shoulders, sleeves, torso and lower garment.
 px(23,43,34,35,topShade);px(18,48,8,22,topShade);px(54,48,8,22,topShade);
 px(25,43,30,32,top);px(20,49,6,17,top);px(54,49,6,17,top);
 px(28,45,23,5,topHi);px(21,51,3,10,topHi);px(56,51,3,10,topHi);
 px(29,73,22,3,mina?"#f2c36e":hana?"#e6e0d4":"#b8a98e");
 if(!saeed&&!naderi){
  // Modest skirt with a layered hem and subtle fabric folds.
  px(22,76,36,11,bottom);px(19,81,42,8,bottom);
  px(24,78,4,8,mina?"#67506a":"#e4e2e4");px(51,78,3,8,mina?"#67506a":"#e4e2e4");
  px(31,79,2,7,mina?"#59435d":"#adb2bd");px(45,79,2,7,mina?"#59435d":"#adb2bd");
 }else{
  // Civilian jacket, visible collar, buttons and trousers.
  px(27,45,26,27,top);px(37,45,3,28,topShade);px(29,46,7,5,"#d7d1c1");
  px(43,46,7,5,"#d7d1c1");px(39,53,2,2,"#e5d2a1");px(39,61,2,2,"#e5d2a1");
  px(28,75,8,12,bottom);px(44,75,8,12,bottom);
  px(28,78,3,2,"#666a6d");px(45,78,3,2,"#666a6d");
 }
 // Arms, hands, neck.
 px(17,56+walk,7,18,topShade);px(56,56-walk,7,18,topShade);
 px(18,58+walk,5,12,top);px(57,58-walk,5,12,top);
 px(18,72+walk,6,7,skin);px(56,72-walk,6,7,skin);
 px(33,36,14,11,skinShade);px(34,36,12,9,skin);
 // Face, ears and light planes.
 px(25,21,30,25,skinShade);px(27,19,26,27,skin);
 px(30,21,18,17,skinHi);px(24,28,4,10,skin);px(52,28,4,10,skin);
 px(28,35,5,4,"#d99d8c");px(47,35,5,4,"#d99d8c");
 // Hair cap and signature fringe, drawn around but not over the face.
 if(mina){
  px(20,12,40,14,hair);px(18,18,10,16,hair);px(52,17,10,17,hair);
  px(22,22,9,5,hair);px(31,18,11,6,hair);px(42,21,10,5,hair);
  px(17,37,8,30,hair);px(55,37,8,31,hair);
  px(20,15,12,3,hairHi);px(42,14,10,3,hairHi);px(18,44,3,12,hairHi);
 }else if(hana){
  px(20,12,40,15,hair);px(18,19,10,17,hair);px(52,18,10,18,hair);
  px(22,22,10,5,hair);px(33,18,10,6,hair);px(43,22,9,5,hair);
  px(17,38,8,30,hair);px(55,37,8,32,hair);
  px(22,15,9,3,hairHi);px(43,14,9,3,hairHi);px(57,43,3,11,hairHi);
 }else{
  px(21,14,38,12,hair);px(24,10,29,8,hair);px(20,20,7,8,hair);
  px(28,13,9,3,hairHi);px(45,12,8,3,hairHi);
 }
 // Eyes, brows, nose, mouth and cheek highlights.
 px(29,29,7,2,hair);px(46,29,7,2,hair);
 px(31,32,4,5,"#392d30");px(47,32,4,5,"#392d30");
 px(32,32,2,2,"#fff8ed");px(48,32,2,2,"#fff8ed");
 px(40,36,2,3,skinShade);px(37,41,7,2,"#a85f62");px(39,41,3,1,"#ffe4d5");
 if(!saeed&&!naderi){px(27,38,4,3,"#e8a1a0");px(51,38,4,3,"#e8a1a0");}
 else{px(31,43,22,3,hair);px(35,45,14,4,hair);}
 // Character-specific accents.
 if(mina){px(59,54,3,7,"#f3cf75");px(60,55,2,3,"#fff1b8");px(24,47,3,8,"#f6a6c6");}
 if(nahid){px(23,53,4,12,"#d7a2a0");px(53,57,4,11,"#d7a2a0");px(37,51,6,3,"#e5c58d");}
 if(rezaei){px(31,51,18,24,"#8b5a2b");px(29,49,4,19,"#6b4226");px(47,49,4,19,"#6b4226");px(35,58,10,2,"#d4a16a");px(37,67,7,2,"#d4a16a");}
 if(hana){px(38,47,5,5,"#e8edf4");px(39,48,3,3,"#f5d98d");px(54,77,3,5,"#7ba9d0");}
 if(saeed){px(34,48,4,5,"#d7d4c9");px(42,48,4,5,"#d7d4c9");}
  if(naderi){px(27,30,13,8,"#6d7778");px(45,30,13,8,"#6d7778");px(39,32,7,2,"#6d7778");px(29,32,9,4,"#b9dce0");px(47,32,9,4,"#b9dce0");}
 // Crisp outer silhouette accents.
 g.strokeStyle="#352b2d";g.lineWidth=1;g.strokeRect(18.5,42.5,43,37);
 // Extra pixel-art finish: fabric seams, hair strands, face lighting and grounded shoe shine.
 // Fine folds make the clothes read as fabric rather than flat blocks.
 px(25,54,2,12,topShade);px(53,55,2,10,topShade);
 px(28,62,3,2,topHi);px(48,66,4,2,topHi);
 px(24,77,4,2,topHi);px(51,80,4,2,topShade);
 // Hair strands frame the cheeks while keeping both faces clearly visible.
 if(!saeed){
  px(18,48,3,12,hairHi);px(59,45,2,14,hairHi);
  px(22,27,3,7,hairHi);px(55,28,2,6,hairHi);
 }else{
  px(23,22,4,2,hairHi);px(48,20,5,2,hairHi);
 }
 // Small warm facial planes and crisp eye highlights.
 px(27,26,2,5,skinHi);px(53,27,2,5,skinShade);
 px(33,33,2,2,"#fffdf2");px(49,33,2,2,"#fffdf2");
 px(35,44,8,1,"#f4c4ae");
 // Shoes, cuffs and tiny fabric highlights.
 px(26,99,5,2,"#9b9584");px(47,99,5,2,"#9b9584");
 px(22,70,3,3,topHi);px(56,70,3,3,topShade);
 if(mina){px(31,50,3,2,"#ffd1df");px(44,58,4,2,"#f6a4c5");}
 if(hana){px(31,55,3,2,"#9bc9e5");px(45,58,4,2,"#a9d2e7");}
 if(saeed){px(37,57,2,3,"#e8dfc9");px(42,64,3,2,"#b7c0c2");}
 return c;
}
function getTownSpriteFrames(id, dir="down"){
 const key=id+"_"+dir;
 if(!townSpriteCache[key]) townSpriteCache[key]=[0,1,2].map(frame=>makePixelTownSprite(id,frame,dir));
 return townSpriteCache[key];
}

function makePixelTownSprite(id, frame=0, dir="down") {
 const front=makePixelTownSpriteFront(id,frame);
 if(dir==="down") return front;
 const c=document.createElement("canvas");c.width=80;c.height=112;
 const g=c.getContext("2d");g.imageSmoothingEnabled=false;
 const hair=id==="mina"?"#65402f":id==="hana"?"#29232d":id==="naderi"?"#302b2b":id==="rezaei"?"#5c4033":"#302b2b";
 const hi=id==="mina"?"#a36c49":id==="hana"?"#62515f":id==="naderi"?"#64504a":id==="rezaei"?"#8c6b4a":"#64504a";
 if(dir==="up"){
  g.drawImage(front,0,0);
  // Cover facial features with the back of the head while retaining the original hair silhouette.
  g.fillStyle=hair;g.fillRect(25,20,30,25);g.fillRect(22,16,36,8);
  g.fillRect(19,24,8,25);g.fillRect(53,24,8,25);
  g.fillStyle=hi;g.fillRect(29,18,9,3);g.fillRect(43,17,8,2);
  g.fillStyle=hair;g.fillRect(30,27,4,7);g.fillRect(45,25,5,8);
  if(id==="mina"||id==="hana"){g.fillRect(17,44,8,27);g.fillRect(55,44,8,27);}
  if(id==="naderi"){g.fillStyle="#3b302d";g.fillRect(24,22,32,5);}
  return c;
 }
 // Side profile: keep the established costume and silhouette, then redraw the head in profile.
 const right=dir==="right";
 g.drawImage(front,right?8:14,0,58,112);
 g.fillStyle=hair;g.fillRect(right?25:39,12,22,17);
 g.fillRect(right?24:43,20,14,17);
 g.fillStyle=hi;g.fillRect(right?29:45,15,8,3);
 // Rebuild the visible cheek, eye and nose on the facing edge.
 g.fillStyle="#c98f78";g.fillRect(right?49:22,25,8,17);
 g.fillStyle="#f7d4bb";g.fillRect(right?45:25,23,13,19);
 g.fillStyle="#392d30";g.fillRect(right?53:24,31,3,4);
 g.fillStyle="#fff8ed";g.fillRect(right?54:25,31,1,1);
 g.fillStyle="#d99d8c";g.fillRect(right?56:20,35,4,4);
 g.fillStyle=hair;g.fillRect(right?37:24,20,12,12);
 if(id==="naderi"){
  g.fillStyle="#6d7778";g.fillRect(right?48:24,30,9,5);
  g.fillStyle="#b9dce0";g.fillRect(right?50:25,31,6,3);
  g.fillStyle="#302b2b";g.fillRect(right?43:29,43,14,4);
 }
 if(id==="mina"||id==="hana"){g.fillStyle=hair;g.fillRect(right?23:50,31,9,40);g.fillRect(right?29:43,57,7,13);}
 return c;
}

function drawTownPeople(){
 townPeople.forEach(p=>{
  const x=p.x-camera.x,y=p.y-camera.y;
  if(x< -60||x>viewW+60||y< -70||y>viewH+70)return;
  const walking=!!p.walking,phase=animTime*8+(p.x*.013);
  let dir=p.facing||"down";
  if(walking){
   const vx=p.vx||0,vy=p.vy||0;
   if(Math.abs(vx)>Math.abs(vy))dir=vx>0?"right":"left";
   else dir=vy>0?"down":"up";
   p.facing=dir;
  }
  const frame=walking?(Math.floor(phase)%2+1):0;
  const bob=walking?Math.abs(Math.sin(phase))*1.1:Math.sin(animTime*2+p.x*.01)*.35;
  const frames=getTownSpriteFrames(p.id,dir);
  ctx.fillStyle="#302923";ctx.globalAlpha=.28;ctx.beginPath();ctx.ellipse(x,y+2,9,3,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(frames[frame],x-20,y-56+bob,40,56);ctx.restore();
  if(p.id==="mina"||p.id==="hana"){
   if(dir==="down"&&Math.floor(animTime*2.1+p.x*.017)%9===0){ctx.fillStyle="#fff7ed";ctx.fillRect(x-4,y-38+bob,2,1);ctx.fillRect(x+3,y-38+bob,2,1);}
  }
  ctx.font="bold 10px Tahoma";ctx.textAlign="center";ctx.lineWidth=2;ctx.strokeStyle="#44352f";ctx.strokeText(p.name,x,y-61+bob);ctx.fillStyle="#fff7df";ctx.fillText(p.name,x,y-61+bob);
  if(Math.hypot(player.x-p.x,player.y-p.y)<95){ctx.fillStyle="#ffe9a0";ctx.font="bold 13px Tahoma";ctx.fillText("✦",x,y-70+bob);}
  ctx.textAlign="start";
 });
}


function updateHomeUI() {
  const title = homeLevel === 0 ? "زمین خالی" : homeLevel === 1 ? "کلبه چوبی" : homeLevel === 2 ? "خانه بزرگ" : "خانه لوکس";
  $("homeStatus").textContent = title + " • سطح " + homeLevel + " | چوب: " + bag.wood + " • سنگ: " + bag.stone + " • سکه: " + player.coins;
  $("buildHome").hidden = homeLevel > 0;
  $("enterHome").hidden = homeLevel === 0;
  $("upgradeHome").hidden = homeLevel === 0 || homeLevel >= 3;
  $("buildHome").disabled = bag.wood < 12 || bag.stone < 6;
  $("upgradeHome").disabled = homeLevel === 1 ? (bag.wood < 18 || bag.stone < 10 || player.coins < 10) : (bag.wood < 30 || bag.stone < 20 || player.coins < 35);
  $("buildHome").textContent = "ساخت کلبه — ۱۲ چوب + ۶ سنگ";
  $("upgradeHome").textContent = homeLevel === 1 ? "ارتقا به خانه بزرگ — ۱۸ چوب + ۱۰ سنگ + ۱۰ سکه" : "ارتقا به خانه لوکس — ۳۰ چوب + ۲۰ سنگ + ۳۵ سکه";
}
function openHomePanel() {
  $("homePanel").hidden = false;
  updateHomeUI();
  syncXpPanel();
}
function handleHomeButton() {
  if (homeInterior) {
    homeInterior = false;
    player.x = homeReturn.x; player.y = homeReturn.y;
    $("homePanel").hidden = true;
    showToast("به جنگل برگشتی 🌲");
    saveQuietly();
    return;
  }
  if (Math.hypot(player.x-playerHome.x, player.y-(playerHome.y+45)) > 150) { showToast("به زمین خانه نزدیک‌تر شو"); return; }
  openHomePanel();
}
function buildPlayerHome() {
  if (homeLevel !== 0 || bag.wood < 12 || bag.stone < 6) { showToast("برای ساخت خانه ۱۲ چوب و ۶ سنگ لازم داری"); return; }
  bag.wood -= 12; bag.stone -= 6; homeLevel = 1;
  updateUI(); updateHomeUI(); saveQuietly();
  showToast("کلبه‌ات ساخته شد! 🏡");
}
function upgradePlayerHome() {
  if (homeLevel === 1 && bag.wood >= 18 && bag.stone >= 10 && player.coins >= 10) {
    bag.wood -= 18; bag.stone -= 10; player.coins -= 10; homeLevel = 2;
  } else if (homeLevel === 2 && bag.wood >= 30 && bag.stone >= 20 && player.coins >= 35) {
    bag.wood -= 30; bag.stone -= 20; player.coins -= 35; homeLevel = 3;
  } else { showToast("منابع یا سکه کافی نداری"); return; }
  updateUI(); updateHomeUI(); saveQuietly();
  showToast("خانه‌ات ارتقا پیدا کرد! ✨");
}
function enterPlayerHome() {
  if (homeLevel < 1) return;
  homeReturn = { x: player.x, y: player.y };
  homeInterior = true; player.x = 450; player.y = 500;
  $("homePanel").hidden = true;
  showToast("به خانه خودت خوش اومدی 🏡");
  saveQuietly(); syncXpPanel();
}
/* ===== Stage 1 — cached ground layer (performance foundation) =====
   The grass / cave floor, forest mounds, small props, cave ceiling formations and crystal glow pools are all
   deterministic (terrainHash of world coordinates), so they are painted ONCE into small offscreen "chunks"
   and then blitted every frame. The artwork code below is the same code that used to run per tile per frame.
   Nothing here reads or writes saved data, gameplay state or rand(). */
const GROUND_CHUNK_TILES = 6;                       // 6 tiles * 48px = 288px = exactly 3 detail cells of 96px
const groundCaches = { forest: new Map(), cave: new Map() };
let groundCacheDpr = 0;
function releaseGroundCaches(){
  for(const m of Object.values(groundCaches)){
    for(const c of m.values()){c.width=c.height=0;}
    m.clear();
  }
}
function getGroundChunk(kind, cx, cy, paintChunk){
  const cache = groundCaches[kind], key = cx + "," + cy;
  let c = cache.get(key);
  if(c){cache.delete(key);cache.set(key,c);return c;}   // re-insert = mark as recently used
  const size = GROUND_CHUNK_TILES * WORLD.tile;
  c = document.createElement("canvas");
  c.width = Math.ceil(size * dpr); c.height = Math.ceil(size * dpr);
  const g = c.getContext("2d");
  g.scale(dpr, dpr);
  g.save(); g.beginPath(); g.rect(0, 0, size, size); g.clip();
  paintChunk(g, cx, cy, size);
  g.restore();
  cache.set(key, c);
  return c;
}
function drawGroundChunks(kind, paintChunk){
  if(groundCacheDpr !== dpr){releaseGroundCaches();groundCacheDpr = dpr;}
  for(const k of Object.keys(groundCaches)){if(k!==kind&&groundCaches[k].size){for(const c of groundCaches[k].values()){c.width=c.height=0;}groundCaches[k].clear();}}
  const size = GROUND_CHUNK_TILES * WORLD.tile, cache = groundCaches[kind];
  const cx0=Math.floor(camera.x/size), cx1=Math.floor((camera.x+viewW-.01)/size);
  const cy0=Math.floor(camera.y/size), cy1=Math.floor((camera.y+viewH-.01)/size);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){
    const c = getGroundChunk(kind, cx, cy, paintChunk);
    // Snap to whole device pixels so chunk seams never show and the ground does not shimmer while scrolling.
    ctx.drawImage(c, Math.round((cx*size-camera.x)*dpr)/dpr, Math.round((cy*size-camera.y)*dpr)/dpr, c.width/dpr, c.height/dpr);
  }
  ctx.restore();
  // Warm up at most ONE chunk per frame in a one-chunk ring around the view, so scrolling never has to build several at once.
  let built = false;
  for(let cy=cy0-1;cy<=cy1+1&&!built;cy++)for(let cx=cx0-1;cx<=cx1+1&&!built;cx++){
    if(cx<0||cy<0||cx*size>=(kind==="cave"?CAVE.w:WORLD.w)||cy*size>=(kind==="cave"?CAVE.h:WORLD.h))continue;
    if(!cache.has(cx+","+cy)){getGroundChunk(kind, cx, cy, paintChunk);built = true;}
  }
  const maxChunks = (cx1-cx0+3)*(cy1-cy0+3)+2;
  while(cache.size>maxChunks){const oldest=cache.keys().next().value;const o=cache.get(oldest);o.width=o.height=0;cache.delete(oldest);}
}

// ----- forest -----
function paintForestTile(ctx,x,y,px,py,t){
  const h=terrainHash(x,y);
  // Stage 2: the base colour, ridge hills, paver squares and per-tile discs were replaced by paintForestField()/ponds below.
  // Small hand-placed-looking grass clusters, distributed deterministically per world tile.
  for(let k=0;k<3;k++){
   const gx=px+5+((x*13+y*7+k*17)%37),gy=py+6+((x*5+y*19+k*11)%35);
   const shade=(k+(x*3+y*5))%3;
   ctx.fillStyle=shade===0?"rgba(24,55,31,.42)":shade===1?"rgba(174,205,112,.48)":"rgba(43,91,43,.36)";
   ctx.fillRect(gx,gy,2,2);
   if((x+y+k)%2===0){ctx.fillRect(gx+2,gy-2,2,2);ctx.fillRect(gx+4,gy,2,2);}
  }
  // A few short blades break up the ground plane without turning every tile into tall grass.
  if(h>.58&&h<.78){
   const bx=px+8+(x*11+y*3)%28,by=py+12+(x*7+y*13)%25;
   ctx.fillStyle="#285b35";ctx.fillRect(bx,by+3,2,6);ctx.fillRect(bx+5,by+1,2,8);ctx.fillRect(bx+10,by+4,2,5);
   ctx.fillStyle="#8fbd6c";ctx.fillRect(bx-1,by+1,3,2);ctx.fillRect(bx+4,by-1,3,2);ctx.fillRect(bx+9,by+2,3,2);
  }
  // Tufts, clover and little wildflowers are seeded by tile coordinates.
  if(h>.27&&h<.47){
   ctx.fillStyle="#315f38";ctx.fillRect(px+9,py+23,2,8);ctx.fillRect(px+14,py+19,2,12);ctx.fillRect(px+19,py+24,2,7);
   ctx.fillStyle="#83aa59";ctx.fillRect(px+8,py+21,3,2);ctx.fillRect(px+14,py+17,3,2);ctx.fillRect(px+19,py+22,3,2);
  }
  if((x*7+y*11)%23===0){
   const fx=px+34,fy=py+10;
   ctx.fillStyle="#3d7041";ctx.fillRect(fx+1,fy+3,2,8);
   ctx.fillStyle=(x+y)%2?"#e8d68b":"#df9ba0";ctx.fillRect(fx-2,fy,3,3);ctx.fillRect(fx+2,fy-1,3,3);ctx.fillRect(fx,fy-3,3,3);
   ctx.fillStyle="#fff0c2";ctx.fillRect(fx,fy,2,2);
  }
  if((x*3-y*5)%31===0){ctx.fillStyle="#b9a57c";ctx.fillRect(px+7,py+39,5,3);ctx.fillStyle="#e1d0a9";ctx.fillRect(px+8,py+39,2,1);}
  if((x*11+y*3)%47===0){ctx.fillStyle="#6e4937";ctx.fillRect(px+28,py+34,8,3);ctx.fillStyle="#a17a4c";ctx.fillRect(px+30,py+32,5,2);}
}
function paintForestMounds(ctx,ox,oy,w,h){
 // Broad, soft-edged forest mounds create depth without blocking movement.
 for(let i=0;i<7;i++){
  const wx=360+i*390,wy=300+(i%3)*610,sx=wx-ox,sy=wy-oy;
  if(sx>-260&&sx<w+260&&sy>-160&&sy<h+160){
   ctx.fillStyle="#294f34";ctx.beginPath();ctx.ellipse(sx,sy+8,154,58,.22,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#4c8046";ctx.beginPath();ctx.ellipse(sx-8,sy-5,143,48,.22,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#78a85c";ctx.beginPath();ctx.ellipse(sx-30,sy-20,83,19,.22,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#a0c276";ctx.fillRect(sx-53,sy-25,13,3);ctx.fillRect(sx+19,sy-13,10,2);
  }
 }
}
function paintForestDetailCell(ctx,gx,gy,x,y){
  const h=terrainHash(gx+517,gy+239);
  if(h>.12&&h<.19){
   ctx.fillStyle="rgba(19,39,25,.25)";ctx.beginPath();ctx.ellipse(x+49,y+66,23,7,-.2,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#315f3b";ctx.beginPath();ctx.moveTo(x+27,y+65);ctx.lineTo(x+34,y+43);ctx.lineTo(x+42,y+57);ctx.lineTo(x+49,y+36);ctx.lineTo(x+56,y+58);ctx.lineTo(x+67,y+46);ctx.lineTo(x+72,y+67);ctx.closePath();ctx.fill();
   ctx.fillStyle="#79a95e";ctx.fillRect(x+39,y+53,3,8);ctx.fillRect(x+52,y+48,3,10);ctx.fillRect(x+63,y+57,3,7);
  }else if(h>.31&&h<.36){
   ctx.fillStyle="rgba(27,37,24,.24)";ctx.beginPath();ctx.ellipse(x+48,y+70,28,6,-.15,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#563c2b";ctx.fillRect(x+25,y+58,47,9);ctx.fillStyle="#80583a";ctx.fillRect(x+29,y+56,39,5);
   ctx.fillStyle="#a17a50";ctx.fillRect(x+35,y+57,5,3);ctx.fillRect(x+56,y+57,4,3);
   ctx.fillStyle="#355d37";ctx.fillRect(x+28,y+52,9,5);ctx.fillRect(x+61,y+51,8,6);
  }else if(h>.57&&h<.63){
   ctx.fillStyle="#315f39";ctx.fillRect(x+47,y+55,2,11);ctx.fillRect(x+42,y+60,3,5);ctx.fillRect(x+52,y+60,3,5);
   ctx.fillStyle=h>.6?"#e6c7d1":"#e8d58b";ctx.fillRect(x+44,y+51,4,4);ctx.fillRect(x+49,y+49,4,4);ctx.fillRect(x+48,y+55,3,3);
   ctx.fillStyle="#fff0c1";ctx.fillRect(x+48,y+53,2,2);
  }else if(h>.91){
   ctx.fillStyle="rgba(23,34,21,.24)";ctx.beginPath();ctx.ellipse(x+52,y+69,13,4,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#ead9ad";ctx.fillRect(x+43,y+56,17,12);ctx.fillStyle="#b85f53";ctx.fillRect(x+42,y+53,19,6);
   ctx.fillStyle="#f3d9a4";ctx.fillRect(x+49,y+55,4,3);ctx.fillStyle="#6c4935";ctx.fillRect(x+46,y+66,2,3);
  }
  if((gx*7+gy*13)%17===0){
   ctx.fillStyle="rgba(37,74,42,.38)";ctx.fillRect(x+12,y+77,2,5);ctx.fillRect(x+18,y+73,2,9);ctx.fillRect(x+23,y+78,2,5);
   ctx.fillStyle="#9bb86b";ctx.fillRect(x+11,y+75,3,2);ctx.fillRect(x+17,y+71,3,2);ctx.fillRect(x+22,y+76,3,2);
  }
}
/* ===== Stage 2 — forest ground: continuous pixel-art terrain, dirt patches and real ponds =====
   Decoration only: nothing here is read by gameplay, saving or rand(). All values come from terrainHash(world coords). */
const FIELD_PX = 2;   // finer 2 CSS-pixel art grain for a visibly richer HD pixel-art ground
const BAYER4 = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
function hexRGB(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
const GRASS_RGB = ["#294f31","#315c35","#396a3b","#437743","#4d854a","#599352","#68a15d","#79ad68","#8abb73"].map(hexRGB);
const DIRT_RGB  = ["#655238","#755f40","#866e49","#987d52","#a68b5d"].map(hexRGB);
const WATER_RGB = ["#1f5163","#2a6b7c","#4a98a4","#a4cdb8","#33572f"].map(hexRGB);   // deep, mid, shallow, shore, wet-bank
function vnoise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const a=terrainHash(ix,iy),b=terrainHash(ix+1,iy),c=terrainHash(ix,iy+1),d=terrainHash(ix+1,iy+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
// One pond per chunk at most, always fully inside its chunk. Never near houses, the river, the cave entrance, the town sign,
// the temple gate, the big mounds, or any tree / rock / bush that makeWorld() already placed.
const FOREST_NO_POND = [[700,520,240],[1900,450,240],[1320,1010,120],[1200,900,130],[2310,900,150],[2080,1450,130],[3000,1710,200],[1800,1640,150]];
const forestPondCache = new Map();
function forestPondForChunk(cx,cy){
  const key=cx+","+cy;
  if(forestPondCache.has(key))return forestPondCache.get(key);
  let pond=null;
  const size=GROUND_CHUNK_TILES*WORLD.tile;
  if(terrainHash(cx+701,cy+903)>.5){
    const rx=42+terrainHash(cx+11,cy+3)*34, ry=rx*(.55+terrainHash(cx+5,cy+17)*.3);
    const ext=Math.max(rx,ry)*1.38+4;
    if(ext*2<size){
      const px=cx*size+ext+terrainHash(cx+41,cy+59)*(size-2*ext), py=cy*size+ext+terrainHash(cx+67,cy+23)*(size-2*ext);
      let ok = px>120&&py>120&&px<WORLD.w-120&&py<WORLD.h-120&&Math.abs(px-2700)>rx*1.4+210;
      for(const z of FOREST_NO_POND){if(Math.hypot(px-z[0],py-z[1])<z[2]+rx)ok=false;}
      for(let i=0;i<7&&ok;i++){const wx=360+i*390,wy=300+(i%3)*610;if(((px-wx)/(154+rx))**2+((py-wy)/(58+ry+10))**2<1)ok=false;}
      for(const r of resources){if(!ok)break;if(((r.x-px)/(rx*1.4+22))**2+((r.y-py)/(ry*1.4+22))**2<1)ok=false;}
      if(ok)pond={x:Math.round(px),y:Math.round(py),rx,ry,seed:cx*31+cy*17};
    }
  }
  forestPondCache.set(key,pond);
  return pond;
}
let fieldCanvas=null,fieldCtx=null,fieldImg=null,fieldN=0;
function paintForestField(g,ox,oy,size,pond){
  const n=size/FIELD_PX;
  if(fieldN!==n){fieldCanvas=document.createElement("canvas");fieldCanvas.width=fieldCanvas.height=n;fieldCtx=fieldCanvas.getContext("2d");fieldImg=fieldCtx.createImageData(n,n);fieldN=n;}
  const d=fieldImg.data;
  for(let ay=0;ay<n;ay++)for(let ax=0;ax<n;ax++){
    const wx=ox+ax*FIELD_PX+1.5,wy=oy+ay*FIELD_PX+1.5,b=BAYER4[(ay&3)*4+(ax&3)];
    // grass: two noise scales -> five greens, ordered-dithered so zones blend like hand-placed pixel art
    const broad=vnoise(wx/250+11,wy/250+7);
    const mid=vnoise(wx/76+3,wy/76+29);
    const fine=vnoise(wx/19+31,wy/19+47);
    const grain=vnoise(wx/7+83,wy/7+61);
    const gv=(.48*broad+.34*mid+.13*fine+.05*grain-.5)*2.55+.5;
    let gi=Math.floor(gv*GRASS_RGB.length+(b-.5)*.95);
    gi=gi<0?0:gi>=GRASS_RGB.length?GRASS_RGB.length-1:gi;
    let c=GRASS_RGB[gi];
    // Broken, irregular earth patches with several soil shades rather than smooth round blobs.
    const soil=vnoise(wx/155+53,wy/155+97)+.22*vnoise(wx/31+5,wy/31+9);
    if(soil+(b-.5)*.11>.79){
      let di=Math.floor((.72*vnoise(wx/25+5,wy/25+9)+.28*fine)*DIRT_RGB.length+(b-.5)*.7);
      di=di<0?0:di>=DIRT_RGB.length?DIRT_RGB.length-1:di;
      c=DIRT_RGB[di];
    }
    // Fine pixel flecks: tiny light blades and deep green pockets create a hand-painted grass surface.
    const fleck=grain+(terrainHash(ax+ox*3,ay+oy*5)-.5)*.18;
    if(fleck>.79&&soil<.78)c=[Math.min(255,c[0]+18),Math.min(255,c[1]+25),Math.min(255,c[2]+12)];
    else if(fleck<.16&&soil<.78)c=[Math.max(0,c[0]-13),Math.max(0,c[1]-17),Math.max(0,c[2]-9)];
    // pond: wobbly outline, depth bands, light shore, dark wet bank
    if(pond){
      const dx=(wx-pond.x)/pond.rx,dy=(wy-pond.y)/pond.ry;
      let dd=Math.sqrt(dx*dx+dy*dy);
      if(dd<1.45){
        dd*=1+.4*(vnoise(wx/20+pond.seed,wy/20+pond.seed*.7)-.5);
        const q=dd+(b-.5)*.07;
        if(q<.5)c=WATER_RGB[0];else if(q<.78)c=WATER_RGB[1];else if(q<.94)c=WATER_RGB[2];else if(q<1.02)c=WATER_RGB[3];else if(q<1.14)c=WATER_RGB[4];
      }
    }
    const o=(ay*n+ax)*4;d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255;
  }
  fieldCtx.putImageData(fieldImg,0,0);
  g.save();g.imageSmoothingEnabled=false;g.drawImage(fieldCanvas,0,0,size,size);g.restore();
}
function paintPondDecor(ctx,pond,ox,oy){
  const x=pond.x-ox,y=pond.y-oy,s=pond.seed;
  for(let k=0;k<3;k++){   // lily pads
    const a=terrainHash(s+k*7,91)*6.283,r=.15+terrainHash(s+k*13,47)*.3;
    const lx=Math.round(x+Math.cos(a)*pond.rx*r),ly=Math.round(y+Math.sin(a)*pond.ry*r);
    ctx.fillStyle="rgba(8,28,30,.35)";ctx.fillRect(lx-5,ly+3,12,3);
    ctx.fillStyle="#3f8a4b";ctx.fillRect(lx-5,ly-2,11,5);ctx.fillRect(lx-3,ly-3,7,7);
    ctx.fillStyle="#66b45f";ctx.fillRect(lx-3,ly-2,4,2);
    ctx.fillStyle="#2a6b7c";ctx.fillRect(lx+2,ly,3,1);
    if(k===0){ctx.fillStyle="#f2b6c8";ctx.fillRect(lx+1,ly-5,4,3);ctx.fillStyle="#fff0c8";ctx.fillRect(lx+2,ly-4,2,1);}
  }
  for(let k=0;k<7;k++){   // reeds and cattails on the bank
    const a=terrainHash(s+k*5,19)*6.283,bx=Math.round(x+Math.cos(a)*pond.rx*1.1),by=Math.round(y+Math.sin(a)*pond.ry*1.1);
    ctx.fillStyle="rgba(15,35,20,.3)";ctx.fillRect(bx-3,by+1,9,2);
    ctx.fillStyle="#2f5d33";ctx.fillRect(bx,by-10,2,11);ctx.fillRect(bx-3,by-7,2,8);ctx.fillRect(bx+3,by-8,2,9);
    ctx.fillStyle="#8fb860";ctx.fillRect(bx-3,by-8,1,2);ctx.fillRect(bx+3,by-9,1,2);
    if(k%2===0){ctx.fillStyle="#7a5238";ctx.fillRect(bx,by-14,3,5);ctx.fillStyle="#a77b55";ctx.fillRect(bx,by-14,1,5);}
  }
  for(let k=0;k<4;k++){   // shore stones
    const a=terrainHash(s+k*9,63)*6.283,sx=Math.round(x+Math.cos(a)*pond.rx*1.16),sy=Math.round(y+Math.sin(a)*pond.ry*1.16);
    ctx.fillStyle="rgba(10,25,20,.3)";ctx.fillRect(sx-5,sy+2,12,3);
    ctx.fillStyle="#5d6862";ctx.fillRect(sx-4,sy-3,9,6);ctx.fillStyle="#8c978c";ctx.fillRect(sx-3,sy-3,5,2);
  }
}
function paintForestChunk(g,cx,cy,size){
  const t=WORLD.tile,C=GROUND_CHUNK_TILES,x0=cx*C,y0=cy*C,ox=cx*size,oy=cy*size;
  const pond=forestPondForChunk(cx,cy);
  const near=(wx,wy,pad)=>pond&&((wx-pond.x)/(pond.rx*1.45+pad))**2+((wy-pond.y)/(pond.ry*1.45+pad))**2<1;
  paintForestField(g,ox,oy,size,pond);
  // small props never overflow their own tile now, so no neighbour ring is needed; skip anything that would sit in the water
  for(let y=y0;y<y0+C;y++)for(let x=x0;x<x0+C;x++){if(near(x*t+24,y*t+24,20))continue;paintForestTile(g,x,y,(x-x0)*t,(y-y0)*t,t);}
  paintForestMounds(g,ox,oy,size,size);
  if(pond)paintPondDecor(g,pond,ox,oy);
  const cells=size/96;
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){if(near(ox+i*96+48,oy+j*96+48,40))continue;paintForestDetailCell(g,ox/96+i,oy/96+j,i*96,j*96);}
}
// Per-frame water life (only for ponds on screen): drifting ripple ring + a few glints. A handful of tiny draws.
function drawForestWaterFx(){
  const size=GROUND_CHUNK_TILES*WORLD.tile;
  const cx0=Math.floor(camera.x/size),cx1=Math.floor((camera.x+viewW)/size),cy0=Math.floor(camera.y/size),cy1=Math.floor((camera.y+viewH)/size);
  for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){
    if(cx<0||cy<0)continue;
    const p=forestPondForChunk(cx,cy);if(!p)continue;
    const x=p.x-camera.x,y=p.y-camera.y;
    if(x<-120||x>viewW+120||y<-100||y>viewH+100)continue;
    const rp=(animTime*.35+p.seed*.13)%1;
    ctx.strokeStyle="rgba(190,230,230,"+(.3*(1-rp))+")";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(x-p.rx*.12,y-p.ry*.05,p.rx*(.16+.5*rp),p.ry*(.16+.5*rp),0,0,Math.PI*2);ctx.stroke();
    for(let k=0;k<5;k++){
      const a=Math.sin(animTime*1.1+k*1.9+p.seed);if(a<.35)continue;
      const ang=k*2.4+p.seed,r=.15+.5*terrainHash(p.seed+k,5);
      const gx=Math.round(x+Math.cos(ang)*p.rx*r),gy=Math.round(y+Math.sin(ang)*p.ry*r);
      ctx.fillStyle="rgba(235,252,248,"+(.2+.55*a)+")";ctx.fillRect(gx,gy,k%2?6:4,1);ctx.fillRect(gx+1,gy-1,2,3);
    }
  }
}
function drawGround(){drawGroundChunks("forest",paintForestChunk);}

// ----- cave -----
function paintCaveDetailCell(ctx,gx,gy,x,y){
  const h=terrainHash(gx+191,gy+73);
  if(h>.18&&h<.27){
   ctx.strokeStyle="rgba(116,139,142,.34)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+17,y+18);ctx.lineTo(x+29,y+29);ctx.lineTo(x+25,y+43);ctx.lineTo(x+42,y+58);ctx.stroke();
   ctx.strokeStyle="rgba(17,25,30,.42)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+29,y+29);ctx.lineTo(x+39,y+23);ctx.stroke();
  }
  if(h>.48&&h<.55){
   ctx.fillStyle="#252d32";ctx.fillRect(x+12,y+68,13,5);ctx.fillRect(x+56,y+23,8,4);
   ctx.fillStyle="#687276";ctx.fillRect(x+14,y+66,7,2);ctx.fillRect(x+58,y+21,4,2);
  }
  if(h>.83){
   ctx.fillStyle="rgba(17,28,33,.34)";ctx.beginPath();ctx.ellipse(x+48,y+52,25,8,.08,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#52646a";ctx.fillRect(x+34,y+43,19,8);ctx.fillRect(x+42,y+38,12,7);
   ctx.fillStyle="#87999a";ctx.fillRect(x+39,y+42,7,2);
  }
  if(h<.075){
   const cx=x+24,cy=y+25;
   ctx.save();ctx.globalAlpha=.22;ctx.fillStyle="#54d8df";ctx.beginPath();ctx.arc(cx,cy,32,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.fillStyle="#286b78";ctx.fillRect(cx-4,cy-12,8,19);ctx.fillRect(cx-10,cy-5,6,12);ctx.fillRect(cx+5,cy-7,6,10);
   ctx.fillStyle="#a4f3e9";ctx.fillRect(cx-2,cy-10,3,12);ctx.fillRect(cx-8,cy-3,2,7);
  }
}
function paintCaveChunk(g,cx,cy,size){
  const t=WORLD.tile,C=GROUND_CHUNK_TILES,x0=cx*C,y0=cy*C,ox=cx*size,oy=cy*size;
  const puddle=cavePuddleForChunk(cx,cy);
  paintCaveField(g,ox,oy,size,puddle);   // Stage 3: flagstone floor, moss and puddles replace the repeating tile blocks
  // layered rock shelves and shadowed ledges
  const shv=caveLayout.shelves;for(let i=0;i<(shv?shv.length:8);i++){const x=shv?shv[i][0]:170+i*185,y=shv?shv[i][1]:180+(i%3)*290,sx=x-ox,sy=y-oy;if(sx>-180&&sx<size+180&&sy>-100&&sy<size+100){g.fillStyle="#20252b";g.beginPath();g.ellipse(sx,sy,105,35,.12,0,Math.PI*2);g.fill();g.fillStyle="#555d63";g.beginPath();g.ellipse(sx-5,sy-10,92,27,.12,0,Math.PI*2);g.fill();g.fillStyle="#858b8b";g.fillRect(sx-35,sy-25,28,5);}}
  g.fillStyle="#17191b";g.fillRect(-ox,-oy,CAVE.w,38);g.fillRect(-ox,CAVE.h-38-oy,CAVE.w,38);g.fillRect(-ox,-oy,38,CAVE.h);g.fillRect(CAVE.w-38-ox,-oy,38,CAVE.h);
  // Mineral seams, floor cracks and small stones
  const cells=size/96;
  // crystal glows spill ~8px outside their 96px cell, so paint one extra ring of cells (the chunk clip trims the rest)
  for(let j=-1;j<=cells;j++)for(let i=-1;i<=cells;i++){if(puddle&&inEllipse(puddle,ox+i*96+48,oy+j*96+48,40))continue;paintCaveDetailCell(g,ox/96+i,oy/96+j,i*96,j*96);}
  // Jagged ceiling formations frame the room without covering its playable floor.
  for(let wx=Math.floor((ox-20)/118)*118;wx<ox+size+20;wx+=118){
    const screenX=wx-ox,h=terrainHash(Math.floor(wx/118)+31,9);
    if(h>.24){
      const len=15+Math.floor(h*30);
      g.fillStyle="#252b30";g.beginPath();g.moveTo(screenX-10,38-oy);g.lineTo(screenX-5,38-oy);g.lineTo(screenX+2,38+len-oy);g.lineTo(screenX+8,38-oy);g.closePath();g.fill();
      g.fillStyle="#687176";g.fillRect(screenX-4,42-oy,2,Math.max(5,len-12));
    }
  }
  // Gentle crystal pools add depth while keeping the cave readable on mobile screens.
  const glows=caveLayout.glows?caveLayout.glows.map(g=>[g[0],g[1],g[2],caveLayout.glowColor||"#3ab9c6"]):[[330,390,105,"#3ab9c6"],[1130,720,125,"#56d9d0"],[1450,1030,95,"#5c9ec7"],[650,120,85,"#4b9da9"]];
  for(const gl of glows){
    const x=gl[0]-ox,y=gl[1]-oy;
    if(x<-gl[2]||x>size+gl[2]||y<-gl[2]||y>size+gl[2])continue;
    const grad=g.createRadialGradient(x,y,4,x,y,gl[2]);grad.addColorStop(0,gl[3]+"30");grad.addColorStop(1,gl[3]+"00");
    g.fillStyle=grad;g.fillRect(x-gl[2],y-gl[2],gl[2]*2,gl[2]*2);
  }
}
function drawCaveGround(){
  drawGroundChunks("cave",paintCaveChunk);
  drawCaveWaterFx();
  ctx.fillStyle="#e0c58a";ctx.font="bold 15px Tahoma";ctx.fillText(mineMode?mineLabel():"غار جنگلی • تالار کریستال",CAVE.w/2-camera.x,75-camera.y);
}
function drawCaveDetails(){}   // Stage 1: cave details are now part of the cached ground chunks
function drawCaveObjects(){if(mineMode)drawMineObjects();}
function drawHouse(x,y,level,isSaman){
 const sx=x-camera.x,sy=y-camera.y;
 ctx.fillStyle="rgba(18,27,20,.32)";ctx.beginPath();ctx.ellipse(sx,sy+27,82,14,0,0,Math.PI*2);ctx.fill();
 if(!isSaman&&level===0){
  ctx.fillStyle="#715337";ctx.fillRect(sx-58,sy+8,116,9);ctx.fillStyle="#b99a68";ctx.fillRect(sx-51,sy-10,102,18);ctx.fillStyle="#493626";ctx.fillRect(sx-13,sy-26,26,18);
  ctx.fillStyle="#f0d99b";ctx.font="bold 12px Tahoma";ctx.textAlign="center";ctx.fillText("زمین خانه",sx,sy-37);ctx.textAlign="start";return;
 }
 const scale=isSaman?1:1+(level-1)*.12,w=118*scale,h=74*scale;
 // adobe walls, timber framing and shaded lower edge
 ctx.fillStyle="#68462f";ctx.fillRect(sx-w/2,sy-h/2,w,h);
 ctx.fillStyle="#b77c4b";ctx.fillRect(sx-w/2+4,sy-h/2+5,w-8,h-12);
 ctx.fillStyle="#9a613b";ctx.fillRect(sx-w/2+4,sy+17,w-8,8);
 ctx.fillStyle="#d49a5d";ctx.beginPath();ctx.moveTo(sx-w/2-13,sy-h/2+4);ctx.lineTo(sx,sy-h/2-34);ctx.lineTo(sx+w/2+13,sy-h/2+4);ctx.lineTo(sx+w/2+6,sy-h/2+14);ctx.lineTo(sx-w/2-6,sy-h/2+14);ctx.closePath();ctx.fill();
 ctx.fillStyle="#77452f";ctx.beginPath();ctx.moveTo(sx-w/2-8,sy-h/2+3);ctx.lineTo(sx,sy-h/2-27);ctx.lineTo(sx+w/2+8,sy-h/2+3);ctx.closePath();ctx.fill();
 ctx.fillStyle="#c88b51";ctx.beginPath();ctx.moveTo(sx-w/2+5,sy-h/2+2);ctx.lineTo(sx,sy-h/2-22);ctx.lineTo(sx+w/2-5,sy-h/2+2);ctx.closePath();ctx.fill();
 ctx.fillStyle="#70452f";ctx.fillRect(sx-w/2+13,sy-h/2+18,18,18);ctx.fillRect(sx+w/2-31,sy-h/2+18,18,18);
 ctx.fillStyle="#a8d0c6";ctx.fillRect(sx-w/2+16,sy-h/2+21,12,12);ctx.fillRect(sx+w/2-28,sy-h/2+21,12,12);
 ctx.strokeStyle="#e7d3a4";ctx.lineWidth=2;ctx.strokeRect(sx-w/2+13,sy-h/2+18,18,18);ctx.strokeRect(sx+w/2-31,sy-h/2+18,18,18);
 ctx.fillStyle="#4b3021";ctx.fillRect(sx-13,sy+1,26,36);ctx.fillStyle="#c18a50";ctx.fillRect(sx+6,sy+17,3,3);
 ctx.fillStyle="#583b2b";ctx.fillRect(sx+w/2-20,sy-h/2-43,12,26);ctx.fillStyle="#d5a16a";ctx.fillRect(sx+w/2-22,sy-h/2-45,16,5);
 ctx.fillStyle="#fff0c2";ctx.font="bold 12px Tahoma";ctx.textAlign="center";ctx.fillText(isSaman?"کلبه سامان":(level===1?"خانه من":level===2?"خانه بزرگ من":"خانه لوکس من"),sx,sy-h/2-53);ctx.textAlign="start";
 if(level>=2||isSaman){ctx.fillStyle="#d8c28a";ctx.fillRect(sx-68,sy+40,136,5);ctx.fillStyle="#4d8b4b";ctx.fillRect(sx-58,sy+45,13,9);ctx.fillRect(sx+45,sy+45,13,9);}
 if(!isSaman&&level>=3){ctx.fillStyle="#e9cf76";ctx.fillRect(sx-3,sy-h/2-30,6,6);ctx.fillStyle="#6c9a55";ctx.fillRect(sx-82,sy+12,13,22);ctx.fillRect(sx+69,sy+12,13,22);}
}


function getHomeInteriorLayout() {
  const w=Math.max(250,Math.min(viewW-30,600));
  const h=Math.max(250,Math.min(viewH-100,450));
  const ox=(viewW-w)/2, oy=(viewH-h)/2+20;
  const scale=Math.min(1,w/420,h/350);
  return {
    w,h,ox,oy,scale,
    bed:{x:ox+22*scale,y:oy+52*scale,w:82*scale,h:120*scale},
    fire:{x:ox+w/2-38*scale,y:oy+28*scale,w:76*scale,h:82*scale},
    window:{x:ox+w-91*scale,y:oy+42*scale,w:62*scale,h:62*scale},
    tv:{x:ox+w-118*scale,y:oy+h-142*scale,w:94*scale,h:82*scale},
    door:{x:ox+w/2-31*scale,y:oy+h-22*scale,w:62*scale,h:22*scale}
  };
}
function drawInterior() {
  const L=getHomeInteriorLayout(),{w,h,ox,oy,scale:s}=L;
  // Dark forest visible beyond the cozy cabin walls.
  ctx.fillStyle="#15231c";ctx.fillRect(0,0,viewW,viewH);
  ctx.fillStyle="#263a2d";ctx.fillRect(ox-7*s,oy-7*s,w+14*s,h+14*s);
  // Timber walls and warm plank floor.
  ctx.fillStyle="#39271f";ctx.fillRect(ox,oy,w,h);
  ctx.fillStyle="#765039";ctx.fillRect(ox+8*s,oy+8*s,w-16*s,h-16*s);
  ctx.fillStyle="#b17a4e";ctx.fillRect(ox+12*s,oy+12*s,w-24*s,Math.max(28,48*s));
  ctx.fillStyle="#5d3d2c";ctx.fillRect(ox+12*s,oy+58*s,w-24*s,h-70*s);
  ctx.fillStyle="#8b6040";
  for(let y=oy+62*s;y<oy+h-18*s;y+=25*s){
    ctx.fillRect(ox+13*s,y,w-26*s,2*s);
    for(let x=ox+18*s+(Math.floor(y/(25*s))%2)*18*s;x<ox+w-18*s;x+=66*s)ctx.fillRect(x,y,2*s,25*s);
  }
  // Wall beams and a little framed decoration.
  ctx.fillStyle="#4a3024";ctx.fillRect(ox+12*s,oy+55*s,w-24*s,5*s);
  ctx.fillStyle="#c99a63";ctx.fillRect(ox+w/2-18*s,oy+19*s,36*s,25*s);
  ctx.fillStyle="#5c3b2b";ctx.fillRect(ox+w/2-14*s,oy+23*s,28*s,17*s);
  ctx.fillStyle="#e6c17c";ctx.fillRect(ox+w/2-2*s,oy+25*s,4*s,13*s);
  // Persian rug with woven border, central medallion and corner motifs.
  const rug={x:ox+w*.23,y:oy+h*.54,w:w*.48,h:h*.30};
  ctx.fillStyle="#341f20";ctx.fillRect(rug.x-3*s,rug.y-3*s,rug.w+6*s,rug.h+6*s);
  ctx.fillStyle="#8c2634";ctx.fillRect(rug.x,rug.y,rug.w,rug.h);
  ctx.fillStyle="#d6ad61";ctx.fillRect(rug.x+5*s,rug.y+5*s,rug.w-10*s,rug.h-10*s);
  ctx.fillStyle="#762432";ctx.fillRect(rug.x+9*s,rug.y+9*s,rug.w-18*s,rug.h-18*s);
  ctx.strokeStyle="#e8c77c";ctx.lineWidth=Math.max(1,1.5*s);ctx.strokeRect(rug.x+13*s,rug.y+13*s,rug.w-26*s,rug.h-26*s);
  ctx.fillStyle="#d6ad61";
  for(let i=0;i<4;i++){const px=rug.x+20*s+i*(rug.w-40*s)/3;ctx.fillRect(px,rug.y+17*s,4*s,4*s);ctx.fillRect(px,rug.y+rug.h-21*s,4*s,4*s);}
  ctx.fillStyle="#d8b66d";ctx.beginPath();ctx.moveTo(rug.x+rug.w/2,rug.y+22*s);ctx.lineTo(rug.x+rug.w/2+13*s,rug.y+rug.h/2);ctx.lineTo(rug.x+rug.w/2,rug.y+rug.h-22*s);ctx.lineTo(rug.x+rug.w/2-13*s,rug.y+rug.h/2);ctx.closePath();ctx.fill();
  ctx.fillStyle="#8c2634";ctx.fillRect(rug.x+rug.w/2-3*s,rug.y+rug.h/2-3*s,6*s,6*s);
  // Window, blue glass, wooden crossbars and curtains.
  const win=L.window;
  ctx.fillStyle="#4a2d20";ctx.fillRect(win.x-5*s,win.y-5*s,win.w+10*s,win.h+10*s);
  const night=worldClock>=20*60||worldClock<6*60;
  ctx.fillStyle=night?"#17294c":currentWeather==="sunny"?"#83c8df":currentWeather==="snow"?"#b9d5e0":"#718b98";
  ctx.fillRect(win.x,win.y,win.w,win.h);
  ctx.fillStyle=night?"#e7e0b4":"#d5e8e2";ctx.fillRect(win.x+win.w*.68,win.y+win.h*.18,3*s,3*s);
  ctx.fillStyle="#4a3024";ctx.fillRect(win.x+win.w/2-2*s,win.y,4*s,win.h);ctx.fillRect(win.x,win.y+win.h/2-2*s,win.w,4*s);
  ctx.fillStyle="#9b3e3b";ctx.fillRect(win.x-10*s,win.y-7*s,12*s,win.h+15*s);ctx.fillRect(win.x+win.w-2*s,win.y-7*s,12*s,win.h+15*s);
  ctx.fillStyle="#c56b55";ctx.fillRect(win.x-8*s,win.y-7*s,8*s,10*s);ctx.fillRect(win.x+win.w-2*s,win.y-7*s,8*s,10*s);
  // Bed with carved frame, linen, pillow and folded blue quilt.
  const bed=L.bed;
  ctx.fillStyle="rgba(0,0,0,.28)";ctx.fillRect(bed.x+5*s,bed.y+bed.h-2*s,bed.w,8*s);
  ctx.fillStyle="#4a2d20";ctx.fillRect(bed.x,bed.y,bed.w,bed.h);
  ctx.fillStyle="#a77a4d";ctx.fillRect(bed.x+4*s,bed.y+4*s,bed.w-8*s,bed.h-8*s);
  ctx.fillStyle="#e9dfc9";ctx.fillRect(bed.x+8*s,bed.y+8*s,bed.w-16*s,bed.h-16*s);
  ctx.fillStyle="#fff4dc";ctx.fillRect(bed.x+12*s,bed.y+12*s,bed.w-24*s,23*s);
  ctx.fillStyle="#d1c4a7";ctx.fillRect(bed.x+15*s,bed.y+31*s,bed.w-30*s,3*s);
  ctx.fillStyle="#315b83";ctx.fillRect(bed.x+8*s,bed.y+42*s,bed.w-16*s,bed.h-50*s);
  ctx.fillStyle="#4c7da5";ctx.fillRect(bed.x+12*s,bed.y+47*s,bed.w-24*s,5*s);
  ctx.fillStyle="#d6b46d";ctx.fillRect(bed.x+bed.w/2-3*s,bed.y+bed.h-18*s,6*s,5*s);
  // Stone fireplace with animated flame and a soft warm glow.
  const fire=L.fire;
  ctx.fillStyle="#514d48";ctx.fillRect(fire.x,fire.y,fire.w,fire.h);
  ctx.fillStyle="#81776b";ctx.fillRect(fire.x+5*s,fire.y+5*s,fire.w-10*s,7*s);
  ctx.fillStyle="#2a2422";ctx.fillRect(fire.x+9*s,fire.y+18*s,fire.w-18*s,fire.h-25*s);
  ctx.fillStyle="#72513b";ctx.fillRect(fire.x+13*s,fire.y+fire.h-17*s,fire.w-26*s,5*s);
  if(houseHeaterOn){
    const glow=ctx.createRadialGradient(fire.x+fire.w/2,fire.y+fire.h-15*s,2*s,fire.x+fire.w/2,fire.y+fire.h-15*s,95*s);
    glow.addColorStop(0,"rgba(255,151,48,.24)");glow.addColorStop(1,"rgba(255,151,48,0)");
    ctx.fillStyle=glow;ctx.fillRect(fire.x-95*s,fire.y-30*s,fire.w+190*s,fire.h+65*s);
    ctx.fillStyle="#e45c24";ctx.beginPath();ctx.moveTo(fire.x+fire.w*.22,fire.y+fire.h-15*s);ctx.quadraticCurveTo(fire.x+fire.w*.08,fire.y+fire.h*.52,fire.x+fire.w*.48,fire.y+fire.h*.38);ctx.quadraticCurveTo(fire.x+fire.w*.86,fire.y+fire.h*.55,fire.x+fire.w*.78,fire.y+fire.h-15*s);ctx.fill();
    ctx.fillStyle="#ffd34f";ctx.beginPath();ctx.moveTo(fire.x+fire.w*.39,fire.y+fire.h-15*s);ctx.quadraticCurveTo(fire.x+fire.w*.35,fire.y+fire.h*.62,fire.x+fire.w*.55,fire.y+fire.h*.58);ctx.quadraticCurveTo(fire.x+fire.w*.7,fire.y+fire.h*.8,fire.x+fire.w*.61,fire.y+fire.h-15*s);ctx.fill();
    ctx.fillStyle="#fff0a6";ctx.fillRect(fire.x+fire.w*.49,fire.y+fire.h*.65,3*s,6*s);
  }else{ctx.fillStyle="#5a5550";ctx.fillRect(fire.x+fire.w*.25,fire.y+fire.h-16*s,fire.w*.5,4*s);}
  // TV stand, drawers and television.
  const tv=L.tv;
  ctx.fillStyle="#4c3021";ctx.fillRect(tv.x-5*s,tv.y+39*s,tv.w+10*s,31*s);
  ctx.fillStyle="#8a5c37";ctx.fillRect(tv.x,tv.y+42*s,tv.w,5*s);
  ctx.fillStyle="#38271f";ctx.fillRect(tv.x+8*s,tv.y+49*s,tv.w*.34,14*s);ctx.fillRect(tv.x+tv.w*.59,tv.y+49*s,tv.w*.34,14*s);
  ctx.fillStyle="#d4ad68";ctx.fillRect(tv.x+tv.w*.23,tv.y+55*s,7*s,2*s);ctx.fillRect(tv.x+tv.w*.72,tv.y+55*s,7*s,2*s);
  ctx.fillStyle="#15191b";ctx.fillRect(tv.x+5*s,tv.y,tv.w-10*s,42*s);
  if(isTvOn){
    ctx.fillStyle="#8fc8df";ctx.fillRect(tv.x+9*s,tv.y+5*s,tv.w-18*s,30*s);
    ctx.fillStyle="#e8f5ed";ctx.fillRect(tv.x+12*s,tv.y+8*s,tv.w-24*s,2*s);
    ctx.fillStyle="#527f91";for(let i=0;i<5;i++)ctx.fillRect(tv.x+10*s,tv.y+(12+i*4)*s,tv.w-20*s,1*s);
    ctx.fillStyle="#e9f2e8";ctx.font="bold "+Math.max(7,8*s)+"px Tahoma";ctx.textAlign="center";ctx.fillText("TV • FORECAST",tv.x+tv.w/2,tv.y+27*s);ctx.textAlign="start";
  }else{ctx.fillStyle="#101416";ctx.fillRect(tv.x+9*s,tv.y+5*s,tv.w-18*s,30*s);ctx.fillStyle="#39444a";ctx.fillRect(tv.x+14*s,tv.y+10*s,tv.w-28*s,2*s);}
  ctx.fillStyle="#b5b9b2";ctx.fillRect(tv.x+tv.w*.43,tv.y+42*s,tv.w*.14,5*s);
  // Door and brass handle.
  const door=L.door;
  ctx.fillStyle="#39251b";ctx.fillRect(door.x,door.y-42*s,door.w,64*s);
  ctx.fillStyle="#795033";ctx.fillRect(door.x+4*s,door.y-38*s,door.w-8*s,60*s);
  ctx.strokeStyle="#a97b4d";ctx.lineWidth=2*s;ctx.strokeRect(door.x+10*s,door.y-32*s,door.w-20*s,46*s);
  ctx.fillStyle="#e6c16e";ctx.beginPath();ctx.arc(door.x+door.w-12*s,door.y-9*s,3*s,0,Math.PI*2);ctx.fill();
  // Labels and warm ambience.
  ctx.fillStyle="#fff0c8";ctx.font="bold 14px Tahoma";ctx.textAlign="center";ctx.fillText("کلبه چوبی من",viewW/2,oy-9);ctx.textAlign="start";
  ctx.fillStyle="#f4dfb1";ctx.font="bold 10px Tahoma";ctx.textAlign="center";
  ctx.fillText("تخت",bed.x+bed.w/2,bed.y+bed.h+12*s);
  ctx.fillText("شومینه",fire.x+fire.w/2,fire.y+fire.h+13*s);
  ctx.fillText("تلویزیون",tv.x+tv.w/2,tv.y+76*s);
  ctx.textAlign="start";
  // A subtle ceiling lamp keeps the room readable on small phone screens.
  ctx.fillStyle="#e4c77d";ctx.fillRect(viewW/2-3*s,oy+4*s,6*s,4*s);
  ctx.fillStyle="rgba(255,224,157,.12)";ctx.beginPath();ctx.arc(viewW/2,oy+8*s,42*s,0,Math.PI*2);ctx.fill();
}
function sleepInBed() {
  if(!homeInterior||mineMode||townMode||templeMode)return;
  if(worldClock>360&&worldClock<1200&&!confirm("هنوز زوده بخوابی؛ می‌خوای روز رو تموم کنی و بری روز بعد؟"))return;
  if(sleepInBed.busy)return;
  sleepInBed.busy=true;moveTarget=null;playerMoving=false;
  $("townFade").classList.add("active");
  setTimeout(()=>{
    player.health=player.maxHealth;
    player.energy=player.maxEnergy;
    playerDebuffs.slow=0;playerDebuffs.blind=0;updateDebuffUI();
    worldClock=6*60;worldDay++;
    activateDailyForecast();
    onNewFarmDay();
    saveQuietly();updateUI();
    $("townFade").classList.remove("active");
    sleepInBed.busy=false;
    showToast("خواب خوبی داشتی! جان و انرژی کامل شد ☀️ روز "+worldDay);
  },420);
}
function toggleHouseHeater() {
  houseHeaterOn=!houseHeaterOn;
  playGameSound("water");
  saveQuietly();
  showToast(houseHeaterOn?"شومینه روشن شد؛ کلبه گرم و روشن شد 🔥":"شومینه خاموش شد ❄️");
}
function getFarmSeasonForDay(day){return ["spring","summer","autumn","winter"][Math.floor((Math.max(1,day)-1)/28)%4];}
function toggleTV() {
  isTvOn=!isTvOn;
  playGameSound("pickup");
  if(!isTvOn){showToast("تلویزیون خاموش شد.");return;}
  if(tvForecast.day!==worldDay+1){
    const season=getFarmSeasonForDay(worldDay+1);
    const possible={
      spring:["sunny","rain","cloudy","thunder"],
      summer:["sunny","thunder","cloudy"],
      autumn:["windy","fog","rain","sunny"],
      winter:["snow","cloudy","fog","sunny"]
    };
    const choices=possible[season]||possible.spring;
    const weather=choices[Math.floor(Math.random()*choices.length)];
    const roll=Math.random();
    const mineLuck=roll<.1?"cursed":roll<.3?"dangerous":roll<.6?"lucky":"normal";
    tvForecast={day:worldDay+1,weather,mineLuck};
    saveQuietly();
  }
  const weatherLabels={sunny:"آفتابی ☀️",rain:"بارانی 🌧️",cloudy:"ابری ☁️",thunder:"رعد و برق ⛈️",snow:"برفی ❄️",fog:"مه‌آلود 🌫️",windy:"بادخیز 🍃"};
  const luckLabels={normal:"عادی 😐",lucky:"شانس بیشتر برای سنگ‌های معدن 💎",dangerous:"هیولاهای قوی‌تر و بیشتر 💀",cursed:"مقدار سنگ معدن کمتر 🕳️"};
  showToast("📺 پیش‌بینی فردا: "+(weatherLabels[tvForecast.weather]||"نامشخص")+" | معدن: "+(luckLabels[tvForecast.mineLuck]||"عادی"));
}

function terrainHash(x,y){let n=(x*374761393+y*668265263)>>>0;n=(n^(n>>>13))*1274126177;return ((n^(n>>>16))>>>0)/4294967295;}
// Stage 1: forest ground + details are painted by paintForestChunk (see "cached ground layer" above)
function drawTree(r) {
 const x=r.x-camera.x,y=r.y-camera.y;
 // A grounded trunk and roots, with a layered, pixel-cut canopy.
 ctx.fillStyle="rgba(16,31,19,.36)";ctx.beginPath();ctx.ellipse(x+4,y+18,37,11,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#382c22";ctx.beginPath();ctx.moveTo(x-8,y+12);ctx.lineTo(x-6,y-17);ctx.lineTo(x-3,y-30);ctx.lineTo(x+7,y-30);ctx.lineTo(x+9,y+12);ctx.closePath();ctx.fill();
 ctx.fillStyle="#795238";ctx.fillRect(x-4,y-22,5,36);ctx.fillStyle="#a17a4d";ctx.fillRect(x+2,y-18,2,27);
 ctx.fillStyle="#4b3526";ctx.fillRect(x-15,y+9,11,4);ctx.fillRect(x+5,y+10,13,4);
 // Deep silhouette.
 ctx.fillStyle="#1e492f";ctx.beginPath();ctx.moveTo(x-38,y-14);ctx.lineTo(x-34,y-39);ctx.lineTo(x-20,y-56);ctx.lineTo(x-5,y-65);ctx.lineTo(x+17,y-59);ctx.lineTo(x+34,y-43);ctx.lineTo(x+39,y-20);ctx.lineTo(x+28,y-4);ctx.lineTo(x-29,y-3);ctx.closePath();ctx.fill();
 // Mid foliage planes.
 ctx.fillStyle="#2b6139";ctx.beginPath();ctx.moveTo(x-32,y-20);ctx.lineTo(x-29,y-42);ctx.lineTo(x-12,y-57);ctx.lineTo(x+5,y-60);ctx.lineTo(x+27,y-44);ctx.lineTo(x+32,y-22);ctx.lineTo(x+19,y-8);ctx.lineTo(x-24,y-8);ctx.closePath();ctx.fill();
 ctx.fillStyle="#397a45";ctx.beginPath();ctx.moveTo(x-20,y-35);ctx.lineTo(x-15,y-54);ctx.lineTo(x+1,y-65);ctx.lineTo(x+19,y-54);ctx.lineTo(x+27,y-36);ctx.lineTo(x+14,y-20);ctx.lineTo(x-13,y-19);ctx.closePath();ctx.fill();
 // Pixel highlights and leaf clusters.
 const leaves=[[-22,-43,8,5,"#5b944e"],[-7,-55,9,4,"#78a95b"],[10,-48,8,5,"#6ca052"],[22,-34,7,4,"#8ab965"],[-27,-23,7,4,"#4f8948"],[1,-30,9,4,"#75a957"],[16,-17,7,4,"#5e984d"],[-10,-16,8,3,"#80ad5b"]];
 for(const a of leaves){ctx.fillStyle=a[4];ctx.fillRect(x+a[0],y+a[1],a[2],a[3]);}
 ctx.fillStyle="#b2c978";ctx.fillRect(x-11,y-60,4,2);ctx.fillRect(x+5,y-52,5,2);ctx.fillRect(x+25,y-38,3,2);
 ctx.fillStyle="#244f32";ctx.fillRect(x-32,y-35,4,9);ctx.fillRect(x+29,y-29,4,8);
 // HD foliage pass: deterministic leaf clusters, layered edge pixels and warm canopy highlights.
 for(let k=0;k<18;k++){
   const h=terrainHash(Math.floor(r.x/7)+k*13,Math.floor(r.y/7)+k*29);
   const lx=x-29+Math.floor(h*59),ly=y-57+Math.floor(terrainHash(k+41,Math.floor(r.x/11))*43);
   const colors=["#326d3e","#43834a","#579653","#70a95b","#8ab96a"];
   ctx.fillStyle=colors[Math.floor(terrainHash(k+9,Math.floor(r.y/13))*colors.length)];
   ctx.fillRect(lx,ly,2+(k%3),2);
   if(k%4===0){ctx.fillStyle="rgba(190,218,133,.72)";ctx.fillRect(lx,ly,2,1);}
 }
 // Small bark grain catches light without changing the tree's collision footprint.
 ctx.fillStyle="#bd9360";ctx.fillRect(x-2,y-16,2,5);ctx.fillRect(x+3,y-7,1,6);
 ctx.fillStyle="#493322";ctx.fillRect(x-5,y-3,2,7);
}
function drawFiberBush(r){
 const x=r.x-camera.x,y=r.y-camera.y;ctx.fillStyle="rgba(12,25,17,.3)";ctx.beginPath();ctx.ellipse(x,y+9,23,7,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#345a35";ctx.beginPath();ctx.arc(x-9,y-5,12,0,Math.PI*2);ctx.arc(x+5,y-10,14,0,Math.PI*2);ctx.arc(x+14,y,10,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#6f9c55";ctx.fillRect(x-12,y-10,7,4);ctx.fillRect(x+1,y-16,7,4);ctx.fillRect(x+10,y-4,6,4);
 ctx.fillStyle="#d8c28a";ctx.fillRect(x-5,y-2,3,5);ctx.fillRect(x+6,y+1,3,4);
}
function drawSandPile(r){
 const x=r.x-camera.x,y=r.y-camera.y;ctx.fillStyle="rgba(31,26,17,.22)";ctx.beginPath();ctx.ellipse(x,y+9,25,7,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#b99b64";ctx.beginPath();ctx.moveTo(x-24,y+7);ctx.lineTo(x-15,y-7);ctx.lineTo(x-3,y-14);ctx.lineTo(x+13,y-10);ctx.lineTo(x+24,y+7);ctx.closePath();ctx.fill();
 ctx.fillStyle="#e0c58a";ctx.fillRect(x-11,y-7,9,3);ctx.fillRect(x+5,y-4,10,3);ctx.fillStyle="#8c754c";ctx.fillRect(x-19,y+3,31,3);
}
function drawMarbleNode(r){
 drawRock(r);const x=r.x-camera.x,y=r.y-camera.y;ctx.fillStyle="#e8e5d9";ctx.fillRect(x-10,y-13,16,8);ctx.fillRect(x-4,y-19,8,5);ctx.fillStyle="#b9c4c1";ctx.fillRect(x-8,y-11,4,3);ctx.fillRect(x+3,y-17,3,3);ctx.fillStyle="#fff";ctx.fillRect(x-6,y-12,7,2);
}
function drawRock(r) {
 const x=r.x-camera.x,y=r.y-camera.y;
 ctx.fillStyle="rgba(15,22,22,.32)";ctx.beginPath();ctx.ellipse(x+3,y+13,25,8,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#333d3b";ctx.beginPath();ctx.moveTo(x-23,y+9);ctx.lineTo(x-20,y-5);ctx.lineTo(x-10,y-17);ctx.lineTo(x+4,y-22);ctx.lineTo(x+18,y-13);ctx.lineTo(x+24,y+1);ctx.lineTo(x+17,y+11);ctx.closePath();ctx.fill();
 ctx.fillStyle="#69756d";ctx.beginPath();ctx.moveTo(x-17,y-5);ctx.lineTo(x-9,y-16);ctx.lineTo(x+3,y-19);ctx.lineTo(x+1,y-7);ctx.lineTo(x-8,y+1);ctx.closePath();ctx.fill();
 ctx.fillStyle="#a2aa94";ctx.beginPath();ctx.moveTo(x-7,y-15);ctx.lineTo(x+4,y-19);ctx.lineTo(x+14,y-11);ctx.lineTo(x+5,y-7);ctx.closePath();ctx.fill();
 ctx.fillStyle="#c2c6a9";ctx.fillRect(x-5,y-15,6,2);ctx.fillRect(x-14,y-5,4,2);
 ctx.fillStyle="#252f2e";ctx.fillRect(x+10,y-2,8,8);ctx.fillRect(x-18,y+5,8,3);
 ctx.fillStyle="#477b48";ctx.fillRect(x-18,y-9,5,3);ctx.fillRect(x+9,y-17,5,2);
 // HD stone facets: crisp mineral flecks, a cool midtone plane and tiny surface fractures.
 ctx.fillStyle="#d0d2bc";ctx.fillRect(x-12,y-10,3,2);ctx.fillRect(x-2,y-19,4,2);ctx.fillRect(x+10,y-11,3,2);
 ctx.fillStyle="#87938a";ctx.fillRect(x-15,y+1,5,2);ctx.fillRect(x+4,y+5,7,2);
 ctx.fillStyle="#303b38";ctx.fillRect(x-3,y-5,2,7);ctx.fillRect(x+13,y-7,2,4);
 ctx.strokeStyle="rgba(25,36,33,.55)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+1,y-12);ctx.lineTo(x-2,y-7);ctx.lineTo(x+1,y-3);ctx.stroke();
}
const FOREST_BOAR_DEFEAT_DURATION = 0.52;
const FOREST_BOAR_PALETTES = {
  normal:{farLeg:"#30251d",bodyDark:"#332a22",body:"#62442f",bodyLight:"#80583a",head:"#4a3326",snout:"#6b4930",nose:"#3b2b22",ear:"#2b241f",tusk:"#e8d7b4",eye:"#f0d18a",nearLeg:"#493326",hoof:"#8b6240"},
  hit:{farLeg:"#c9a68e",bodyDark:"#b08d76",body:"#e4c2a5",bodyLight:"#f1d9bf",head:"#c49f84",snout:"#dfb99a",nose:"#765d4e",ear:"#9c7a64",tusk:"#fff0cf",eye:"#fff2c2",nearLeg:"#b58f77",hoof:"#ead0b4"}
};
function isForestBoarRenderable(e) {
  return e.kind==="forestBoar"&&(e.alive||(e.defeatTimer||0)>0);
}
function drawForestBoar(e) {
  const x=e.x-camera.x,y=e.y-camera.y,phase=animTime*12+e.spawnX*.01;
  const defeated=!e.alive&&(e.defeatTimer||0)>0;
  const progress=defeated?Math.max(0,Math.min(1,1-e.defeatTimer/FOREST_BOAR_DEFEAT_DURATION)):0;
  const alpha=defeated?Math.max(.12,1-progress*.88):1;
  const palette=(e.hitFlashTimer||0)>0?FOREST_BOAR_PALETTES.hit:FOREST_BOAR_PALETTES.normal;
  const stride=e.walking?Math.round(Math.sin(phase)*2):0;
  const bob=e.walking?Math.round(Math.abs(Math.sin(phase))*1.4):0;
  const facing=e.facing===-1?-1:1;
  const rearFar=-stride,rearNear=stride,frontFar=stride,frontNear=-stride;
  ctx.save();ctx.globalAlpha=alpha*.52;
  ctx.fillStyle="rgba(10,18,12,.34)";
  ctx.beginPath();ctx.ellipse(x,y+13,23,7,0,0,Math.PI*2);ctx.fill();
  ctx.restore();
  ctx.save();ctx.globalAlpha=alpha;
  ctx.translate(x,y+bob+progress*5);
  if(defeated)ctx.rotate((facing===-1?-1:1)*progress*.95);
  ctx.scale(facing,1);
  if(defeated)ctx.scale(1,1-progress*.42);
  // Far legs sit behind the body; the diagonal pair alternates during the trot.
  ctx.fillStyle=palette.farLeg;
  ctx.fillRect(-14,6+rearFar,5,10);ctx.fillRect(7,5+frontFar,5,11);
  ctx.fillStyle=palette.bodyDark;ctx.fillRect(-19,-11,34,20);
  ctx.fillStyle=palette.body;ctx.fillRect(-16,-17,27,12);
  ctx.fillStyle=palette.bodyLight;ctx.fillRect(-11,-18,16,5);
  ctx.fillStyle=palette.head;ctx.fillRect(7,-17,15,15);
  ctx.fillStyle=palette.snout;ctx.fillRect(15,-13,10,9);
  ctx.fillStyle=palette.nose;ctx.fillRect(19,-9,8,5);
  ctx.fillStyle=palette.ear;ctx.fillRect(8,-25,7,10);ctx.fillRect(16,-23,6,8);
  ctx.fillStyle=palette.tusk;ctx.fillRect(18,-4,3,6);
  ctx.fillStyle=palette.eye;ctx.fillRect(15,-15,3,3);
  // Near legs move opposite the far pair, with small pixel-stepped hoof highlights.
  ctx.fillStyle=palette.nearLeg;
  ctx.fillRect(-7,6+rearNear,5,10);ctx.fillRect(14,5+frontNear,5,11);
  ctx.fillStyle=palette.hoof;
  ctx.fillRect(-14,7+rearFar,3,3);ctx.fillRect(7,6+frontFar,3,3);
  ctx.fillRect(-7,7+rearNear,3,3);ctx.fillRect(14,6+frontNear,3,3);
  ctx.restore();
  if(e.alive){
    ctx.fillStyle="#1c211c";ctx.fillRect(x-20,y-31,40,5);
    ctx.fillStyle="#d86f58";ctx.fillRect(x-19,y-30,38*Math.max(0,e.hp/e.max),3);
  }
}

function drawIron(r) {
 drawRock(r);const x=r.x-camera.x,y=r.y-camera.y;
 ctx.fillStyle="#9b593e";ctx.fillRect(x-7,y-6,6,5);ctx.fillRect(x+5,y+1,7,5);
 ctx.fillStyle="#e0a06b";ctx.fillRect(x-6,y-7,3,3);ctx.fillRect(x+7,y,3,3);
 ctx.fillStyle="#5a3b35";ctx.fillRect(x-1,y-2,4,8);
}

function drawSlime(e) {
 const x=e.x-camera.x,y=e.y-camera.y,b=Math.sin(animTime*4.4+e.spawnX*.01)*1.6;
 ctx.fillStyle="rgba(10,28,19,.32)";ctx.beginPath();ctx.ellipse(x,y+10,21,7,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#244b36";ctx.beginPath();ctx.moveTo(x-20,y+4);ctx.quadraticCurveTo(x-23,y-14+b,x-9,y-18+b);ctx.quadraticCurveTo(x,y-27+b,x+12,y-16+b);ctx.quadraticCurveTo(x+24,y-10+b,x+19,y+5);ctx.closePath();ctx.fill();
 ctx.fillStyle="#5c9c55";ctx.beginPath();ctx.moveTo(x-17,y+2);ctx.quadraticCurveTo(x-18,y-12+b,x-7,y-15+b);ctx.quadraticCurveTo(x+1,y-23+b,x+11,y-13+b);ctx.quadraticCurveTo(x+20,y-8+b,x+15,y+2);ctx.closePath();ctx.fill();
 ctx.fillStyle="#9dce78";ctx.fillRect(x-9,y-14+b,8,4);ctx.fillRect(x+3,y-17+b,6,3);
 ctx.fillStyle="#e7ead4";ctx.fillRect(x-9,y-5+b,5,6);ctx.fillRect(x+5,y-5+b,5,6);
 ctx.fillStyle="#26342b";ctx.fillRect(x-7,y-3+b,3,4);ctx.fillRect(x+7,y-3+b,3,4);
 ctx.fillStyle="#345e3c";ctx.fillRect(x-16,y+7,8,3);ctx.fillRect(x+9,y+7,8,3);
 ctx.fillStyle="#263d2e";ctx.fillRect(x-19,y-29,38,5);ctx.fillStyle="#e3c56d";ctx.fillRect(x-19,y-29,38*(e.hp/e.max),5);
}


function drawMimic(e){
 const x=e.x-camera.x,y=e.y-camera.y;
 ctx.fillStyle="rgba(8,12,12,.35)";ctx.beginPath();ctx.ellipse(x,y+16,27,8,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#46514d";ctx.beginPath();ctx.moveTo(x-25,y+14);ctx.lineTo(x-21,y-13);ctx.lineTo(x-7,y-25);ctx.lineTo(x+15,y-22);ctx.lineTo(x+26,y-5);ctx.lineTo(x+23,y+16);ctx.closePath();ctx.fill();
 ctx.fillStyle="#718078";ctx.fillRect(x-13,y-15,9,5);ctx.fillRect(x+6,y-15,9,5);
 ctx.fillStyle="#ff5148";ctx.fillRect(x-11,y-14,5,3);ctx.fillRect(x+8,y-14,5,3);
 ctx.fillStyle="#171b1a";ctx.fillRect(x-12,y+1,24,8);ctx.fillStyle="#e8dfc9";for(let i=-9;i<=7;i+=8)ctx.fillRect(x+i,y+1,4,4);
 ctx.fillStyle="#18211d";ctx.fillRect(x-22,y-39,44,5);ctx.fillStyle="#e15c45";ctx.fillRect(x-22,y-39,44*Math.max(0,e.hp/e.max),5);
}
function drawWorm(e){
 const x=e.x-camera.x,y=e.y-camera.y,w=Math.sin(animTime*9+e.spawnX)*4;
 ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(x,y+13,18,6,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<4;i++){ctx.fillStyle=i%2?"#542b70":"#8c4aa4";ctx.beginPath();ctx.ellipse(x-12+i*8,y+Math.sin(animTime*8+i)*2,8,10+(i===3?w:0),0,0,Math.PI*2);ctx.fill();}
 ctx.fillStyle="#f1e8ff";ctx.fillRect(x-6,y-8,4,5);ctx.fillRect(x+3,y-8,4,5);ctx.fillStyle="#201628";ctx.fillRect(x-5,y-6,2,3);ctx.fillRect(x+4,y-6,2,3);
}
function drawFairy(e){
 const x=e.x-camera.x,y=e.y-camera.y+Math.sin(animTime*3+e.spawnY)*6;
 ctx.fillStyle="rgba(163,34,76,.22)";ctx.beginPath();ctx.arc(x,y,29,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#39243e";ctx.beginPath();ctx.ellipse(x-13,y-8,9,15,-.45,0,Math.PI*2);ctx.ellipse(x+13,y-8,9,15,.45,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#702b50";ctx.fillRect(x-7,y-3,14,18);ctx.fillStyle="#e7d9dc";ctx.beginPath();ctx.arc(x,y-12,7,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#17131c";ctx.fillRect(x-8,y-21,16,7);ctx.fillRect(x-10,y-15,4,17);ctx.fillRect(x+6,y-15,4,17);
 ctx.fillStyle="#ff525c";ctx.fillRect(x-4,y-13,2,3);ctx.fillRect(x+2,y-13,2,3);
 ctx.fillStyle="#211725";ctx.fillRect(x-17,y-34,34,4);ctx.fillStyle="#cf668c";ctx.fillRect(x-17,y-34,34*Math.max(0,e.hp/e.max),4);
}

function drawCrystalGuardian(e) {
  const x=e.x-camera.x,y=e.y-camera.y;
  const hover = Math.sin(animTime * 2.2) * 2.5;
  ctx.fillStyle="#182b39";ctx.fillRect(x-24,y+13,48,8);
  ctx.fillStyle="#536b86";ctx.fillRect(x-22,y-12+hover,44,28);ctx.fillRect(x-16,y-22+hover,32,12);
  ctx.fillStyle="#78dce8";ctx.fillRect(x-15,y-28,10,17);ctx.fillRect(x+5,y-25,10,14);ctx.fillRect(x-5,y-39,10,16);
  ctx.fillStyle="#b5f6ff";ctx.fillRect(x-11,y-8,6,6);ctx.fillRect(x+6,y-8,6,6);
  ctx.fillStyle="#17232e";ctx.fillRect(x-24,y-49,48,5);
  ctx.fillStyle="#55d9e8";ctx.fillRect(x-24,y-49,48*(e.hp/e.max),5);
}
function drawForestNpc() {
 const x=forestNpc.x-camera.x,y=forestNpc.y-camera.y;
 const near=Math.hypot(player.x-forestNpc.x,player.y-forestNpc.y)<145;
 if(x< -70||x>viewW+70||y< -90||y>viewH+70)return;
 drawPixelPerson(x,y+39,{hair:"#aaa99f",hairHi:"#e6e0d0",skin:"#c99475",skinLight:"#edc2a2",top:"#3f6650",topHi:"#91b58a",bottom:"#45423b",boots:"#302d29",accent:"#d9bd7e"},{walking:!!forestNpc.walking,step:forestNpc.walking?Math.sin(animTime*11)*2.1:Math.sin(animTime*2.2)*.35,armSwing:forestNpc.walking?Math.sin(animTime*11)*.34:Math.sin(animTime*1.7)*.025,bob:forestNpc.walking?Math.abs(Math.sin(animTime*11))*.8:Math.sin(animTime*2.4)*.6,facing:forestNpc.facing||"down",scale:.88,beard:true,beardColor:"#d7d3c8",old:true});
 ctx.save();ctx.translate(x,y+39);ctx.scale(.88,.88);ctx.fillStyle="#a85e43";ctx.fillRect(-8,-43,16,5);ctx.fillRect(2,-39,5,10);ctx.fillStyle="#e0bd79";ctx.fillRect(-7,-43,3,2);ctx.fillStyle="#70513a";ctx.fillRect(8,-28,8,11);ctx.fillStyle="#b78a58";ctx.fillRect(9,-27,6,3);ctx.restore();
 if(!npcQuest.claimed){ctx.fillStyle="#ffe58a";ctx.font="bold 17px Tahoma";ctx.textAlign="center";ctx.fillText("!",x,y-57);}
 ctx.fillStyle="#fff2c7";ctx.font="bold 12px Tahoma";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#34432e";ctx.strokeText(forestNpc.name+" • "+forestNpc.role,x,y-47);ctx.fillText(forestNpc.name+" • "+forestNpc.role,x,y-47);ctx.textAlign="start";
}

// ── کمکی: تیره/روشن کردن رنگ هگز ──
function shadeHex(hex,factor){
  if(!hex||hex[0]!=="#"||hex.length<7)return hex;
  const r=Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(1,3),16)*factor)));
  const g=Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(3,5),16)*factor)));
  const b=Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(5,7),16)*factor)));
  return "#"+r.toString(16).padStart(2,"0")+g.toString(16).padStart(2,"0")+b.toString(16).padStart(2,"0");
}
// ── کاراکتر پیکسلی با ۴ جهت و ۴ فریم راه رفتن (سبک Stardew، پیکسل تمیز) ──
function drawPixelPerson(x,base,p,opts={}){
  const facing=opts.facing||"down";
  const scale=opts.scale||1;
  const walking=opts.walking!==undefined?!!opts.walking:Math.abs(opts.step||0)>0.5;
  const bob=opts.bob||0;
  const isUp=facing==="up",isLeft=facing==="left",isRight=facing==="right",isDown=!isUp&&!isLeft&&!isRight;

  // فازها
  const wf=walking?Math.floor(animTime*8)%4:0;              // ۰=خنثی ۱=چپ جلو ۲=عبور ۳=راست جلو
  const blinkPhase=(animTime*0.45)%1;
  const blinking=blinkPhase>0.93&&blinkPhase<0.97;
  const headBob=walking?(wf===0||wf===1||wf===3?-1:0):0;

  // رنگ‌ها با shade خودکار
  const hair=p.hair||"#3a2a1e";
  const hairHi=p.hairHi||shadeHex(hair,1.5);
  const skin=p.skin||"#d7a17e";
  const skinLight=p.skinLight||"#f0c5a2";
  const skinShade=p.skinShade||shadeHex(skin,0.8);
  const top=p.top||"#294967";
  const topHi=p.topHi||shadeHex(top,1.3);
  const topShade=p.topShade||shadeHex(top,0.7);
  const bottom=p.bottom||"#393c46";
  const bottomShade=shadeHex(bottom,0.75);
  const boots=p.boots||"#252b34";
  const bootsHi=shadeHex(boots,1.5);
  const accent=p.accent||"#d8c49a";

  ctx.save();
  ctx.translate(Math.round(x),Math.round(base+bob));
  ctx.scale(scale,scale);
  ctx.imageSmoothingEnabled=false;

  // ── سایه‌ی زمین (با گام تغییر می‌کنه) ──
  ctx.fillStyle="rgba(14,20,17,.32)";
  ctx.beginPath();
  ctx.ellipse(0,1,11,4,0,0,Math.PI*2);
  ctx.fill();

  // آفست‌های فریم
  let legL=0,legR=0,armL=0,armR=0;
  const armMotion=Math.max(-1,Math.min(1,opts.armSwing||0));
  if(walking){
    if(wf===1){legL=-2;legR=2;armL=2;armR=-2;}
    else if(wf===3){legL=2;legR=-2;armL=-2;armR=2;}
  }
  armL+=Math.round(armMotion*3);
  armR-=Math.round(armMotion*3);

  // ── پاها ──
  if(isLeft||isRight){
    // نمای پروفایل: یک پا جلو، یک پا عقب
    const sign=isLeft?-1:1;
    // پای عقب (تیره‌تر)
    ctx.fillStyle=bottomShade;
    ctx.fillRect(sign*2,-20+(-legR),5,18);
    ctx.fillStyle=boots;
    ctx.fillRect(sign*2-1,-6+(-legR),6,6);
    // پای جلو
    ctx.fillStyle=bottom;
    ctx.fillRect(sign*-1,-20+(-legL),5,18);
    ctx.fillStyle=boots;
    ctx.fillRect(sign*-1-1,-6+(-legL),6,6);
    ctx.fillStyle=bootsHi;
    ctx.fillRect(sign*-1-1,-4+(-legL),5,1);
  }else{
    // نمای جلو/عقب: دو پا کنار هم
    const liftL=walking&&wf===3?-3:0;
    const liftR=walking&&wf===1?-3:0;
    // پای چپ
    ctx.fillStyle=bottomShade;
    ctx.fillRect(-6,-20,5,16);
    ctx.fillStyle=bottom;
    ctx.fillRect(-6,-20+liftL,4,14);
    ctx.fillStyle=boots;
    ctx.fillRect(-7,-6+liftL,6,6);
    ctx.fillStyle=bootsHi;
    ctx.fillRect(-7,-4+liftL,5,1);
    // پای راست
    ctx.fillStyle=bottomShade;
    ctx.fillRect(1,-20,5,16);
    ctx.fillStyle=bottom;
    ctx.fillRect(2,-20+liftR,4,14);
    ctx.fillStyle=boots;
    ctx.fillRect(1,-6+liftR,6,6);
    ctx.fillStyle=bootsHi;
    ctx.fillRect(2,-4+liftR,5,1);
  }

  // ── بالاتنه ──
  const bodyY=-42+headBob;
  ctx.fillStyle=topShade;
  ctx.fillRect(-8,bodyY,16,22);
  ctx.fillStyle=top;
  ctx.fillRect(-7,bodyY,14,20);
  ctx.fillStyle=topHi;
  ctx.fillRect(-6,bodyY,12,2);
  // کمربند
  ctx.fillStyle=accent;
  ctx.fillRect(-7,bodyY+18,14,2);
  // یقه (فقط جلو)
  if(isDown){
    ctx.fillStyle=topHi;
    ctx.fillRect(-4,bodyY+1,8,2);
  }

  // ── دست‌ها ──
  if(isLeft||isRight){
    // پروفایل: یک دست جلو، یک دست عقب
    const sign=isLeft?-1:1;
    // دست عقب
    ctx.fillStyle=topShade;
    ctx.fillRect(sign*6,bodyY+4-armR,3,10);
    ctx.fillStyle=skin;
    ctx.fillRect(sign*6,bodyY+13-armR,3,3);
    // دست جلو
    ctx.fillStyle=top;
    ctx.fillRect(sign*-5,bodyY+4+armL,3,10);
    ctx.fillStyle=skin;
    ctx.fillRect(sign*-5,bodyY+13+armL,3,3);
  }else{
    // نمای جلو/عقب
    ctx.fillStyle=topShade;
    ctx.fillRect(-11,bodyY+4+armL,3,10);
    ctx.fillStyle=top;
    ctx.fillRect(-10,bodyY+4+armL,2,9);
    ctx.fillStyle=skin;
    ctx.fillRect(-11,bodyY+13+armL,3,3);
    ctx.fillStyle=topShade;
    ctx.fillRect(7,bodyY+4+armR,3,10);
    ctx.fillStyle=top;
    ctx.fillRect(8,bodyY+4+armR,2,9);
    ctx.fillStyle=skin;
    ctx.fillRect(7,bodyY+13+armR,3,3);
  }

  // ── گردن ──
  ctx.fillStyle=skinShade;
  ctx.fillRect(-3,-44+headBob,6,3);

  // ── سر ──
  const headY=-60+headBob;
  ctx.fillStyle=skin;
  ctx.fillRect(-7,headY,14,16);
  ctx.fillStyle=skinLight;
  ctx.fillRect(-6,headY+1,12,14);

  // ── صورت ──
  if(isDown){
    // چشم‌ها
    ctx.fillStyle="#2a1f1a";
    if(blinking){
      ctx.fillRect(-4,headY+7,3,1);
      ctx.fillRect(1,headY+7,3,1);
    }else{
      ctx.fillRect(-4,headY+6,2,3);
      ctx.fillRect(2,headY+6,2,3);
      ctx.fillStyle="#fff";
      ctx.fillRect(-4,headY+7,1,1);
      ctx.fillRect(2,headY+7,1,1);
    }
    // بینی
    ctx.fillStyle=skinShade;
    ctx.fillRect(-1,headY+10,2,1);
    // دهان
    ctx.fillStyle="#a85f62";
    ctx.fillRect(-2,headY+12,4,1);
  }else if(isLeft){
    ctx.fillStyle="#2a1f1a";
    if(blinking){ctx.fillRect(-5,headY+7,3,1);}
    else{ctx.fillRect(-5,headY+6,2,3);ctx.fillStyle="#fff";ctx.fillRect(-5,headY+7,1,1);}
    ctx.fillStyle="#a85f62";
    ctx.fillRect(-6,headY+12,2,1);
  }else if(isRight){
    ctx.fillStyle="#2a1f1a";
    if(blinking){ctx.fillRect(2,headY+7,3,1);}
    else{ctx.fillRect(3,headY+6,2,3);ctx.fillStyle="#fff";ctx.fillRect(3,headY+7,1,1);}
    ctx.fillStyle="#a85f62";
    ctx.fillRect(4,headY+12,2,1);
  }

  // ── مو ──
  const hairY=headY-8;
  ctx.fillStyle=hair;
  if(isDown){
    ctx.fillRect(-8,hairY,16,8);
    ctx.fillRect(-8,hairY+4,3,6);
    ctx.fillRect(5,hairY+4,3,6);
  }else if(isUp){
    ctx.fillRect(-8,hairY,16,12);
    ctx.fillRect(-7,hairY+10,14,4);
    ctx.fillRect(-6,hairY+14,12,2);
  }else{
    ctx.fillRect(-8,hairY,16,10);
    ctx.fillRect(isLeft?5:-8,hairY+6,3,5);
  }
  ctx.fillStyle=hairHi;
  ctx.fillRect(-5,hairY+2,4,2);
  ctx.fillRect(2,hairY+1,4,1);

  // ── ریش ──
  if(opts.beard){
    ctx.fillStyle=opts.beardColor||"#d7d3c8";
    ctx.fillRect(-6,headY+12,12,4);
    ctx.fillRect(-5,headY+14,10,2);
    ctx.fillRect(-3,headY+16,6,2);
  }

  // ── چین‌های پیری ──
  if(opts.old){
    ctx.fillStyle="rgba(60,40,30,.3)";
    ctx.fillRect(-6,headY+4,2,1);
    ctx.fillRect(4,headY+4,2,1);
  }

  ctx.restore();
}
function drawPlayer(){
 const x=player.x-camera.x,y=player.y-camera.y;
 const leg=playerMoving?Math.sin(animTime*13)*3.2:0;
 const actionPhase=playerActionTimer>0?1-playerActionTimer/playerActionDuration:0;
 const actionSwing=playerActionTimer>0?Math.sin(actionPhase*Math.PI):0;
 const idleBreath=Math.sin(animTime*1.8)*.45;
 const armSwing=playerActionTimer>0?actionSwing*(playerActionType==="attack"?1.12:.82):playerMoving?Math.sin(animTime*13)*.48:idleBreath*.08;
 drawPixelPerson(x,y+36,{hair:"#50382a",hairHi:"#98704f",skin:"#d7a17e",skinLight:"#f0c5a2",top:"#294967",topHi:"#5e8caf",bottom:"#393c46",boots:"#252b34",accent:"#d8c49a"},{walking:playerMoving,step:leg,armSwing,bob:playerMoving?Math.abs(Math.sin(animTime*13))*1.2:idleBreath,facing:playerFacing,scale:.82});
 // Visible armor is drawn over the base outfit and follows the player animation.
 const armor=player.armorLevel||0;
 if(armor>0){
   const bob=playerMoving?Math.abs(Math.sin(animTime*13))*1.2:Math.sin(animTime*2.4)*.35;
   const by=y+36+bob;
   ctx.save();ctx.translate(x,by);ctx.scale(.82,.82);const ax=0,ay=0;
   if(armor===1){
     // Iron cuirass, shoulder guards and bracers.
     ctx.fillStyle="#58636d";ctx.fillRect(ax-9,ay-44,18,23);
     ctx.fillStyle="#aeb9c1";ctx.fillRect(ax-7,ay-43,14,3);ctx.fillRect(ax-7,ay-37,14,2);
     ctx.fillStyle="#77838d";ctx.fillRect(ax-10,ay-40,4,10);ctx.fillRect(ax+6,ay-40,4,10);
     ctx.fillStyle="#c7d0d5";ctx.fillRect(ax-12,ay-40,5,5);ctx.fillRect(ax+7,ay-40,5,5);
     ctx.fillStyle="#3d4851";ctx.fillRect(ax-8,ay-22,16,3);
     ctx.fillStyle="#d2b66e";ctx.fillRect(ax-2,ay-22,4,3);
   }else{
     // Crystal armor: bright cyan plates with a faceted chest gem.
     ctx.fillStyle="#236d83";ctx.fillRect(ax-10,ay-44,20,23);
     ctx.fillStyle="#58d4df";ctx.fillRect(ax-7,ay-43,14,3);ctx.fillRect(ax-7,ay-37,3,12);ctx.fillRect(ax+4,ay-37,3,12);
     ctx.fillStyle="#83f4ec";ctx.fillRect(ax-12,ay-41,5,6);ctx.fillRect(ax+7,ay-41,5,6);
     ctx.fillStyle="#17485e";ctx.fillRect(ax-8,ay-23,16,4);
     ctx.fillStyle="#d5ffff";ctx.beginPath();ctx.moveTo(ax,ay-39);ctx.lineTo(ax+4,ay-34);ctx.lineTo(ax,ay-29);ctx.lineTo(ax-4,ay-34);ctx.closePath();ctx.fill();
     ctx.fillStyle="#3c9caf";ctx.fillRect(ax-2,ay-35,2,2);
   }
   ctx.restore();
 }
 const tool=TOOL_INFO[selectedTool];
 if(tool&&selectedTool!=="hand"){ctx.save();ctx.font="16px Tahoma";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(tool.icon,x+(playerFacing==="left"?-17:17),y+3);ctx.restore();}
 if(attackFlash>0){ctx.save();ctx.translate(x,y);ctx.scale(.82,.82);ctx.strokeStyle="#fff0a8";ctx.lineWidth=3;ctx.beginPath();const a=playerFacing==="left"?Math.PI:playerFacing==="up"?-Math.PI/2:playerFacing==="down"?Math.PI/2:0;ctx.arc(0,0,39,a-.75,a+.75);ctx.stroke();ctx.restore();}
}

function nightStrength(){const h=worldClock/60;const dusk=h>=18&&h<21?(h-18)/3:h>=21||h<5?1:h>=5&&h<7?(7-h)/2:0;return Math.max(0,Math.min(.68,dusk*.68));}
/* ===== Stage 3 — lighting, night cycle, cave floor and particles =====
   Visual only. Reads worldClock / positions / flags, never writes them. Cosmetic randomness uses Math.random only; the seeded world generator is never touched. */
function smooth01(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
function inEllipse(p,wx,wy,pad){return ((wx-p.x)/(p.rx*1.45+pad))**2+((wy-p.y)/(p.ry*1.45+pad))**2<1;}

// ---- Sky tint over 24h: [hour, r, g, b, darkness]. Smoothstep between keys = no visible steps, golden dusk and pink dawn.
const AMBIENT_KEYS=[[0,10,18,39,.68],[5,10,18,39,.68],[6.2,86,58,96,.40],[7.4,255,196,140,.07],[8.4,255,230,190,0],[16.5,255,225,170,0],[17.8,255,176,106,.09],[19,122,62,86,.32],[20.4,36,30,70,.55],[21.6,10,18,39,.68],[24,10,18,39,.68]];
const AMB={r:10,g:18,b:39,a:0};
const CAVE_AMB={r:7,g:12,b:22,a:.52};
function computeAmbient(){
  const h=(((worldClock/60)%24)+24)%24;
  let k=1;while(k<AMBIENT_KEYS.length-1&&h>AMBIENT_KEYS[k][0])k++;
  const a=AMBIENT_KEYS[k-1],b=AMBIENT_KEYS[k],t=smooth01((h-a[0])/(b[0]-a[0]));
  AMB.r=Math.round(a[1]+(b[1]-a[1])*t);AMB.g=Math.round(a[2]+(b[2]-a[2])*t);AMB.b=Math.round(a[3]+(b[3]-a[3])*t);AMB.a=a[4]+(b[4]-a[4])*t;
  return AMB;
}

// ---- Light layer: darkness is built on a tiny (1/4 size) canvas, light holes are cut with a pre-rendered soft sprite, then it is drawn once.
const LIGHT_SCALE=3;
const LIGHT_SMOOTH=false;
let lightCanvas=null,lightCtx=null,lightSprite=null,glowSprites=null;
const LIGHTS=[];let lightN=0;
function makeGlowSprite(rgb){
  const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  const gr=g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,"rgba("+rgb+",1)");gr.addColorStop(.35,"rgba("+rgb+",.55)");gr.addColorStop(1,"rgba("+rgb+",0)");
  g.fillStyle=gr;g.fillRect(0,0,128,128);return c;
}
function ensureLightAssets(){
  if(lightCanvas)return;
  lightCanvas=document.createElement("canvas");lightCtx=lightCanvas.getContext("2d");
  lightSprite=makeGlowSprite("255,255,255");
  glowSprites=[makeGlowSprite("255,205,125"),makeGlowSprite("120,228,236"),makeGlowSprite("255,150,70"),makeGlowSprite("205,255,120")];   // warm, cool, fire, firefly
}
function pushLight(x,y,r,i,k){   // screen-space; k: 0 warm, 1 cool crystal, 2 fire
  if(x+r<0||x-r>viewW||y+r<0||y-r>viewH)return;
  const L=LIGHTS[lightN]||(LIGHTS[lightN]={});L.x=x;L.y=y;L.r=r;L.i=i;L.k=k;lightN++;
}
const TOWN_LAMPS=[[560,760],[1080,760],[760,340],[980,350],[250,650],[1450,650]];
const CAVE_GLOWS=[[330,390,105],[1130,720,125],[1450,1030,95],[650,120,85]];
function gatherForestLights(){
  lightN=0;
  const fl=1+Math.sin(animTime*7.3)*.025+Math.sin(animTime*13.1)*.015;
  pushLight(player.x-camera.x,player.y-camera.y-8,168*fl,.95,0);                                   // player's lantern
  if(homeLevel>0)pushLight(playerHome.x-camera.x,playerHome.y-camera.y+36,125,.8,0);               // own house
  pushLight(samanHome.x-camera.x,samanHome.y-camera.y+36,125,.8,0);                                // Saman's house
}
function gatherTownLights(){
  lightN=0;
  const fl=1+Math.sin(animTime*7.3)*.025;
  pushLight(player.x-camera.x,player.y-camera.y-8,150*fl,.8,0);
  for(const p of TOWN_LAMPS)pushLight(p[0]-camera.x,p[1]-camera.y-28,128+Math.sin(animTime*5+p[0])*3,.9,0);
}
function gatherCaveLights(){
  lightN=0;
  const fl=1+Math.sin(animTime*6.1)*.02+Math.sin(animTime*11.7)*.012;
  pushLight(player.x-camera.x,player.y-camera.y-6,215*fl,.95,0);
  for(const r of caveResources){if(r.type!=="crystal"||caveHarvested.has(r.id))continue;pushLight(r.x-camera.x,r.y-camera.y-10,125,.8,1);}
  for(const g of (caveLayout.glows||CAVE_GLOWS))pushLight(g[0]-camera.x,g[1]-camera.y,g[2]*1.15,.55,1);
  for(const c of caveChests){if(!c.opened)pushLight(c.x-camera.x,c.y-camera.y,52,.5,0);}
  if(mineMode)mineLights();
}
function drawLightLayer(amb){
  if(amb.a<.004)return;
  ensureLightAssets();
  const S=LIGHT_SCALE,lw=Math.ceil(viewW/S),lh=Math.ceil(viewH/S);
  if(lightCanvas.width!==lw||lightCanvas.height!==lh){lightCanvas.width=lw;lightCanvas.height=lh;}
  const g=lightCtx;
  g.globalCompositeOperation="source-over";g.globalAlpha=1;g.clearRect(0,0,lw,lh);
  g.globalAlpha=amb.a;g.fillStyle="rgb("+amb.r+","+amb.g+","+amb.b+")";g.fillRect(0,0,lw,lh);
  g.globalCompositeOperation="destination-out";
  for(let i=0;i<lightN;i++){const L=LIGHTS[i],r=L.r/S;g.globalAlpha=L.i;g.drawImage(lightSprite,L.x/S-r,L.y/S-r,r*2,r*2);}
  g.globalAlpha=1;g.globalCompositeOperation="source-over";
  // warm / cool tint of the lit area is painted into the SAME small canvas, so the whole light pass costs one full-screen blit
  g.globalCompositeOperation="source-over";
  const ga=Math.min(.3,amb.a*.45);
  for(let i=0;i<lightN;i++){const L=LIGHTS[i],r=L.r*.8/S;g.globalAlpha=L.i*ga;g.drawImage(glowSprites[L.k],L.x/S-r,L.y/S-r,r*2,r*2);}
  g.globalAlpha=1;
  ctx.save();ctx.imageSmoothingEnabled=LIGHT_SMOOTH;
  ctx.drawImage(lightCanvas,0,0,lw*S,lh*S);
  ctx.restore();
}
function drawNightOverlay(){
  if(caveMode){gatherCaveLights();drawLightLayer(CAVE_AMB);return;}
  computeAmbient();
  if(AMB.a>.004){if(townMode)gatherTownLights();else gatherForestLights();drawLightLayer(AMB);}
  if(!townMode)drawFireflies();
}

// ---- Particles: one small pooled list, hard-capped, auto-scaled. FX.level 2 = full, 1 = half, 0 = off (chosen from measured frame time).
const FX={level:2,avg:.0167,since:0,scene:"",stepT:0,fresh:true};
const PARTS=[],FLIES=[],PART_MAX=100;
const LEAF_COLORS=["#4f9a4a","#78b85f","#a7d46b","#c9b24a","#6f8f3a"];
const CHIP_COLORS={tree:["#7a5238","#a77b55","#4f9a4a","#78b85f"],stone:["#8c978c","#5d6862","#c4ccc4"],iron:["#d88c56","#ffcf7a","#8c978c"],crystal:["#68e5e8","#c9fbf4","#3aa8b4"],bush:["#4f9a4a","#78b85f","#a7d46b"],sand:["#d8c38a","#bba66b"],marble:["#e3e7e8","#bdc6c9"]};
function fxScene(){return (templeMode||homeInterior)?"none":caveMode?"cave":townMode?"town":"forest";}
function addPart(p){if(PARTS.length<PART_MAX)PARTS.push(p);}
function spawnGatherFx(type,x,y,done){
  if(FX.level<=0)return;
  const cols=CHIP_COLORS[type]||CHIP_COLORS.stone,n=Math.round((done?10:5)*(FX.level>1?1:.6)),oy=type==="tree"?-24:-10;
  for(let k=0;k<n;k++){
    const life=.45+Math.random()*.35;
    addPart({k:1,x:x+(Math.random()-.5)*16,y:y+oy+(Math.random()-.5)*8,vx:(Math.random()-.5)*120,vy:-(40+Math.random()*90),life:life,max:life,c:cols[k%cols.length],s:Math.random()<.3?3:2,glow:type==="iron"||type==="crystal"});
  }
}
function spawnPickupFx(x,y,type){
  if(FX.level<=0)return;
  const c=type==="coin"?"#ffe27a":type==="crystal"?"#9ff3ee":type==="potion"?"#e3a9ff":type==="iron"?"#ffcf9a":"#f2f2e8";
  for(let k=0;k<(FX.level>1?6:3);k++){const life=.55+Math.random()*.3;addPart({k:3,x:x+(Math.random()-.5)*22,y:y-4+(Math.random()-.5)*10,vx:(Math.random()-.5)*14,vy:-(18+Math.random()*26),life:life,max:life,c:c});}
}
function updateParticles(dt){
  // pick the effects level from the measured frame time (slow phones get fewer particles; it recovers if the game speeds up)
  FX.avg+=(dt-FX.avg)*.04;FX.since+=dt;
  if(FX.since>3&&FX.avg>.031&&FX.level>0){FX.level--;FX.since=0;}
  else if(FX.since>20&&FX.avg<.0215&&FX.level<2){FX.level++;FX.since=0;}
  const sc=fxScene();
  if(sc!==FX.scene){FX.scene=sc;PARTS.length=0;FLIES.length=0;FX.fresh=true;}
  if(sc==="none")return;
  const lvl=FX.level;
  // move / expire
  for(let i=PARTS.length-1;i>=0;i--){
    const p=PARTS[i];p.life-=dt;
    if(p.k===0){   // leaf
      p.ph+=dt*2.4;p.x+=(p.vx*(1+.5*Math.sin(animTime*.3))+Math.sin(p.ph)*14)*dt;p.y+=p.vy*dt;
      if(p.y>camera.y+viewH+40||p.x>camera.x+viewW+170||p.x<camera.x-230)p.life=0;
    }else if(p.k===1){p.vy+=260*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}                 // chips
    else if(p.k===2){p.x+=p.vx*dt;p.y+=p.vy*dt;}                                // dust puff
    else if(p.k===3){p.x+=p.vx*dt;p.y+=p.vy*dt;}                                // pickup sparkle
    else if(p.k===4){                                                           // cave mote (wraps around the view)
      p.ph+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
      if(p.x<camera.x-20)p.x+=viewW+40;else if(p.x>camera.x+viewW+20)p.x-=viewW+40;
      if(p.y<camera.y-20)p.y+=viewH+40;else if(p.y>camera.y+viewH+20)p.y-=viewH+40;
    }
    if(p.life<=0){PARTS[i]=PARTS[PARTS.length-1];PARTS.pop();}
  }
  // ambient spawners
  let leaves=0,motes=0;for(const p of PARTS){if(p.k===0)leaves++;else if(p.k===4)motes++;}
  if(sc==="forest"){
    const night=computeAmbient().a,want=night<.25?(lvl>1?12:lvl>0?6:0):0;
    for(let n=0;leaves<want&&n<2;n++,leaves++){
      PARTS.push({k:0,x:camera.x+Math.random()*(viewW+260)-130,y:FX.fresh?camera.y+Math.random()*viewH:camera.y-24-Math.random()*50,vx:18+Math.random()*26,vy:16+Math.random()*20,ph:Math.random()*6.28,life:30,c:LEAF_COLORS[(Math.random()*LEAF_COLORS.length)|0]});
    }
    const wantF=night>.2?(lvl>1?14:lvl>0?7:0):0;
    while(FLIES.length<wantF)FLIES.push({x:camera.x+Math.random()*viewW,y:camera.y+Math.random()*viewH,a:Math.random()*6.28,sp:8+Math.random()*10,ph:Math.random()*6.28});
    while(FLIES.length>wantF)FLIES.pop();
    for(const f of FLIES){
      f.a+=Math.sin(animTime*.7+f.ph)*1.6*dt;f.x+=Math.cos(f.a)*f.sp*dt;f.y+=Math.sin(f.a)*f.sp*dt;
      if(f.x<camera.x-60)f.x+=viewW+120;else if(f.x>camera.x+viewW+60)f.x-=viewW+120;
      if(f.y<camera.y-60)f.y+=viewH+120;else if(f.y>camera.y+viewH+60)f.y-=viewH+120;
    }
  }else if(sc==="cave"){
    const want=lvl>1?16:lvl>0?8:0;
    for(let n=0;motes<want&&n<3;n++,motes++)PARTS.push({k:4,x:camera.x+Math.random()*viewW,y:camera.y+Math.random()*viewH,vx:(Math.random()-.5)*7,vy:-1-Math.random()*5,ph:Math.random()*6.28,life:1e9});
    if(motes>want){for(let i=PARTS.length-1;i>=0&&motes>want;i--){if(PARTS[i].k===4){PARTS.splice(i,1);motes--;}}}
  }
  FX.fresh=false;
  // footstep dust
  if(playerMoving&&lvl>0){
    FX.stepT-=dt;
    if(FX.stepT<=0){FX.stepT=.17;const life=.5;addPart({k:2,x:player.x+(Math.random()-.5)*8,y:player.y+11,vx:(Math.random()-.5)*14,vy:-(6+Math.random()*10),life:life,max:life,c:sc==="cave"?"#8f9aa0":sc==="town"?"#d9c9a0":"#cdbb8c"});}
  }else FX.stepT=0;
}
function drawParticles(){
  if(!PARTS.length)return;
  ctx.save();
  for(const p of PARTS){
    const x=Math.round(p.x-camera.x),y=Math.round(p.y-camera.y);
    if(x<-20||x>viewW+20||y<-20||y>viewH+20)continue;
    if(p.k===0){ctx.globalAlpha=p.life<1?p.life:1;ctx.fillStyle=p.c;if(Math.sin(p.ph)>0)ctx.fillRect(x,y,3,2);else ctx.fillRect(x,y,2,3);}
    else if(p.k===1){const a=Math.min(1,p.life/.2);if(p.glow){ctx.globalAlpha=a*.3;ctx.fillStyle=p.c;ctx.fillRect(x-2,y-2,p.s+4,p.s+4);}ctx.globalAlpha=a;ctx.fillStyle=p.c;ctx.fillRect(x,y,p.s,p.s);}
    else if(p.k===2){const t=1-p.life/p.max,s=2+t*3;ctx.globalAlpha=.38*(1-t);ctx.fillStyle=p.c;ctx.fillRect(Math.round(x-s/2),Math.round(y-s/2),Math.round(s),Math.round(s));}
    else if(p.k===3){const a=Math.min(1,p.life/.25);ctx.globalAlpha=a;ctx.fillStyle=p.c;ctx.fillRect(x,y-2,1,5);ctx.fillRect(x-2,y,5,1);}
    else if(p.k===4){ctx.globalAlpha=.12+.22*(.5+.5*Math.sin(p.ph*1.3));ctx.fillStyle="#bfeff0";ctx.fillRect(x,y,2,2);}
  }
  ctx.restore();
}
function drawFireflies(){
  if(!FLIES.length)return;
  const k=Math.min(1,Math.max(0,(AMB.a-.2)*4));if(k<=0)return;
  ensureLightAssets();
  ctx.save();ctx.globalCompositeOperation="lighter";
  for(const f of FLIES){
    const b=.5+.5*Math.sin(animTime*2.3+f.ph*3),a=b*k;if(a<.05)continue;
    const x=f.x-camera.x,y=f.y-camera.y,r=11+b*5;
    ctx.globalAlpha=a*.55;ctx.drawImage(glowSprites[3],x-r,y-r,r*2,r*2);
    ctx.globalAlpha=a;ctx.fillStyle="#f4ffb0";ctx.fillRect(Math.round(x),Math.round(y),2,2);
  }
  ctx.restore();
}

// ---- Cave floor: irregular flagstones (jittered-cell seams), mossy patches and a few puddles, painted once into cached chunks.
let CAVE_STONE_RGB=["#20252b","#292f36","#323941","#3c444d","#474f58"].map(hexRGB);
let CAVE_MOSS_RGB=["#26393c","#2e474a","#385558"].map(hexRGB);
const CAVE_SEAM_RGB=hexRGB("#171c21");
const CAVE_WATER_RGB=["#10303d","#1a4859","#2b6f80","#8fb8b4","#1b2a30"].map(hexRGB);
const CAVE_CELL=72;
const CAVE_STONE_DEF=CAVE_STONE_RGB,CAVE_MOSS_DEF=CAVE_MOSS_RGB;
let caveSeed=0,caveLayout={shelves:null,glows:null,glowColor:null};   // 72 * 4 = 288 = one chunk, so seam cells line up with chunk borders
const cavePuddleCache=new Map();
function cavePuddleForChunk(cx,cy){
  const key=cx+","+cy;
  if(cavePuddleCache.has(key))return cavePuddleCache.get(key);
  let p=null;const size=GROUND_CHUNK_TILES*WORLD.tile;
  if(terrainHash(cx+311+caveSeed,cy+523)>.55){
    const rx=24+terrainHash(cx+13,cy+71)*22,ry=rx*(.5+terrainHash(cx+97,cy+5)*.3),ext=Math.max(rx,ry)*1.38+4;
    if(ext*2<size){
      const px=cx*size+ext+terrainHash(cx+43,cy+61)*(size-2*ext),py=cy*size+ext+terrainHash(cx+79,cy+29)*(size-2*ext);
      let ok=px>100&&py>100&&px<CAVE.w-100&&py<CAVE.h-100&&Math.hypot(px-800,py-650)>120+rx&&Math.hypot(px-800,py-1080)>130+rx;
      for(const r of caveResources){if(!ok)break;if(((r.x-px)/(rx*1.4+24))**2+((r.y-py)/(ry*1.4+24))**2<1)ok=false;}
      for(const c of (mineData?mineSolids():caveChests)){if(!ok)break;if(((c.x-px)/(rx*1.4+30))**2+((c.y-py)/(ry*1.4+30))**2<1)ok=false;}
      if(ok)p={x:Math.round(px),y:Math.round(py),rx,ry,seed:cx*23+cy*41};
    }
  }
  cavePuddleCache.set(key,p);return p;
}
const caveFx=new Float32Array(7*7),caveFy=new Float32Array(7*7),caveFh=new Float32Array(7*7);
function paintCaveField(g,ox,oy,size,puddle){
  const n=size/FIELD_PX,cn=size/CAVE_CELL+3,c0x=Math.floor(ox/CAVE_CELL)-1,c0y=Math.floor(oy/CAVE_CELL)-1;
  if(fieldN!==n){fieldCanvas=document.createElement("canvas");fieldCanvas.width=fieldCanvas.height=n;fieldCtx=fieldCanvas.getContext("2d");fieldImg=fieldCtx.createImageData(n,n);fieldN=n;}
  for(let j=0;j<cn;j++)for(let i=0;i<cn;i++){
    const gi=c0x+i,gj=c0y+j,k=j*cn+i;
    caveFx[k]=(gi+.15+.7*terrainHash(gi+401+caveSeed,gj+17))*CAVE_CELL;caveFy[k]=(gj+.15+.7*terrainHash(gi+29+caveSeed,gj+433))*CAVE_CELL;caveFh[k]=terrainHash(gi+601+caveSeed,gj+77);
  }
  const d=fieldImg.data;
  for(let ay=0;ay<n;ay++)for(let ax=0;ax<n;ax++){
    const wx=ox+ax*FIELD_PX+1.5,wy=oy+ay*FIELD_PX+1.5,b=BAYER4[(ay&3)*4+(ax&3)];
    const i0=Math.floor(wx/CAVE_CELL)-c0x,j0=Math.floor(wy/CAVE_CELL)-c0y;
    let m1=1e9,m2=1e9,sh=.5;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
      const k=(j0+dj)*cn+(i0+di),dx=wx-caveFx[k],dy=wy-caveFy[k],dd=dx*dx+dy*dy;
      if(dd<m1){m2=m1;m1=dd;sh=caveFh[k];}else if(dd<m2)m2=dd;
    }
    const edge=Math.sqrt(m2)-Math.sqrt(m1);
    const v=(.55*vnoise(wx/200+5+caveSeed*.37,wy/200+9+caveSeed*.23)+.45*vnoise(wx/50+17,wy/50+3)-.5)*1.7+.5;
    let si=Math.floor(v*5+(sh-.5)*.7+(b-.5)*.8);si=si<0?0:si>4?4:si;
    let c;
    if(edge<2.2)c=CAVE_SEAM_RGB;
    else{
      if(edge<6&&b<.5)si=si>0?si-1:0;
      c=CAVE_STONE_RGB[si];
      if(edge>2.2&&vnoise(wx/120+211+caveSeed*.41,wy/120+57)+(b-.5)*.08>.74){let mi=Math.floor(vnoise(wx/24+9,wy/24+31)*3+(b-.5)*.8);mi=mi<0?0:mi>2?2:mi;c=CAVE_MOSS_RGB[mi];}
    }
    if(puddle){
      const dx=(wx-puddle.x)/puddle.rx,dy=(wy-puddle.y)/puddle.ry;let dd=Math.sqrt(dx*dx+dy*dy);
      if(dd<1.45){
        dd*=1+.4*(vnoise(wx/18+puddle.seed,wy/18+puddle.seed*.7)-.5);const q=dd+(b-.5)*.07;
        if(q<.5)c=CAVE_WATER_RGB[0];else if(q<.78)c=CAVE_WATER_RGB[1];else if(q<.94)c=CAVE_WATER_RGB[2];else if(q<1.02)c=CAVE_WATER_RGB[3];else if(q<1.14)c=CAVE_WATER_RGB[4];
      }
    }
    const o=(ay*n+ax)*4;d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255;
  }
  fieldCtx.putImageData(fieldImg,0,0);
  g.save();g.imageSmoothingEnabled=false;g.drawImage(fieldCanvas,0,0,size,size);g.restore();
}
function drawCaveWaterFx(){
  const size=GROUND_CHUNK_TILES*WORLD.tile;
  const cx0=Math.floor(camera.x/size),cx1=Math.floor((camera.x+viewW)/size),cy0=Math.floor(camera.y/size),cy1=Math.floor((camera.y+viewH)/size);
  for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){
    if(cx<0||cy<0)continue;
    const p=cavePuddleForChunk(cx,cy);if(!p)continue;
    const x=p.x-camera.x,y=p.y-camera.y;if(x<-90||x>viewW+90||y<-70||y>viewH+70)continue;
    const rp=(animTime*.3+p.seed*.11)%1;
    ctx.strokeStyle="rgba(150,225,230,"+(.28*(1-rp))+")";ctx.lineWidth=1.2;
    ctx.beginPath();ctx.ellipse(x,y,p.rx*(.14+.5*rp),p.ry*(.14+.5*rp),0,0,Math.PI*2);ctx.stroke();
    for(let k=0;k<3;k++){
      const a=Math.sin(animTime*1.2+k*2.1+p.seed);if(a<.4)continue;
      const ang=k*2.7+p.seed,r=.15+.45*terrainHash(p.seed+k,7);
      ctx.fillStyle="rgba(210,250,250,"+(.2+.5*a)+")";ctx.fillRect(Math.round(x+Math.cos(ang)*p.rx*r),Math.round(y+Math.sin(ang)*p.ry*r),4,1);
    }
  }
}
function drawLootDrops(){for(const d of lootDrops){if(d.x<camera.x-40||d.x>camera.x+viewW+40||d.y<camera.y-40||d.y>camera.y+viewH+40)continue;const x=d.x-camera.x,y=d.y-camera.y+Math.sin(animTime*3+d.x*.02)*2;const colors={coin:"#f5c94b",stone:"#aab1b8",iron:"#d88c56",crystal:"#68e5e8",potion:"#c779ef"};ctx.fillStyle="rgba(0,0,0,.28)";ctx.beginPath();ctx.ellipse(x,y+8,10,4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=colors[d.type]||"#fff";if(d.type==="crystal"){ctx.beginPath();ctx.moveTo(x,y-11);ctx.lineTo(x+7,y-2);ctx.lineTo(x+3,y+7);ctx.lineTo(x-4,y+6);ctx.lineTo(x-7,y-2);ctx.closePath();ctx.fill();}else if(d.type==="coin"){ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff0a8";ctx.fillRect(x-2,y-4,3,8);}else{ctx.fillRect(x-6,y-6,12,12);ctx.fillStyle="#fff";ctx.fillRect(x-3,y-4,3,3);}}}

function drawAncientBridge(){
 const rx=2700-camera.x;
 // A broad, animated river cuts across the eastern forest and reaches the map edges.
 ctx.fillStyle="#173f4b";ctx.fillRect(rx-76,-camera.y,152,WORLD.h);
 for(let y=0;y<WORLD.h;y+=64){const sy=y-camera.y;ctx.fillStyle="#245e68";ctx.fillRect(rx-68,sy+8,136,34);ctx.fillStyle="#4b9290";ctx.fillRect(rx-48+Math.sin(y*.03+animTime)*12,sy+17,42,3);ctx.fillRect(rx+12+Math.cos(y*.025+animTime)*10,sy+30,28,2);ctx.fillStyle="#183c49";ctx.fillRect(rx-75,sy+47,150,5);}
 // River banks
 ctx.fillStyle="#806c45";ctx.fillRect(rx-91,-camera.y,15,WORLD.h);ctx.fillRect(rx+76,-camera.y,15,WORLD.h);
 // Stone piers appear after the first construction phase.
 if(bridgeStage>=1){for(const side of [-1,1]){const x=rx+side*44;ctx.fillStyle="#26363a";ctx.fillRect(x-17,1650-camera.y,34,120);ctx.fillStyle="#89918a";ctx.fillRect(x-14,1653-camera.y,28,110);ctx.fillStyle="#c1bda4";ctx.fillRect(x-17,1647-camera.y,34,9);}}
 // The old broken span is visible even before repairs.
 const by=1710-camera.y;
 ctx.fillStyle="#3c2a20";ctx.fillRect(rx-154,by-13,308,26);
 if(bridgeStage>=2){
  ctx.fillStyle="#69452b";ctx.fillRect(rx-150,by-19,300,38);
  for(let i=0;i<12;i++){const x=rx-145+i*25;ctx.fillStyle=i%2?"#a87945":"#bd8d52";ctx.fillRect(x,by-17,20,34);ctx.fillStyle="#e0b879";ctx.fillRect(x+2,by-15,15,3);}
  ctx.fillStyle="#523a27";ctx.fillRect(rx-153,by-25,306,6);ctx.fillRect(rx-153,by+19,306,6);
  for(const side of [-1,1]){ctx.fillStyle="#8d6238";ctx.fillRect(rx+side*139,by-47,8,70);ctx.fillStyle="#d4ad70";ctx.fillRect(rx+side*136,by-49,14,5);} }else{
  ctx.fillStyle="#9b7043";ctx.fillRect(rx-130,by-9,92,8);ctx.fillRect(rx+34,by+4,86,8);ctx.fillStyle="#4b3021";ctx.fillRect(rx-44,by-24,8,50);ctx.fillRect(rx+58,by-28,8,49);
 }
 if(bridgeStage>=3){
  ctx.fillStyle="#e5d29b";ctx.fillRect(rx-8,by-12,16,24);ctx.fillStyle="#6dd8d2";ctx.fillRect(rx-4,by-8,8,16);
  ctx.fillStyle="#b7a77c";ctx.fillRect(2835-camera.x,by-13,180,26);ctx.fillStyle="#d8c99d";for(let i=0;i<7;i++)ctx.fillRect(2844-camera.x+i*25,by-10,13,3);
  const gx=3000-camera.x,gy=1710-camera.y;
  ctx.fillStyle="#493b30";ctx.fillRect(gx-48,gy-75,96,84);ctx.fillStyle="#b49a69";ctx.fillRect(gx-40,gy-69,80,76);ctx.fillStyle="#493b30";ctx.fillRect(gx-19,gy-5,38,50);ctx.fillStyle="#d5bd83";ctx.fillRect(gx-50,gy-83,100,12);ctx.fillRect(gx-57,gy-77,14,72);ctx.fillRect(gx+43,gy-77,14,72);ctx.fillStyle="#f0d99b";ctx.font="bold 14px Tahoma";ctx.textAlign="center";ctx.fillText("معبد باستانی",gx,gy-98);ctx.textAlign="start";
 }else{
  const gx=3000-camera.x,gy=1710-camera.y;ctx.fillStyle="#78684e";ctx.fillRect(gx-35,gy-38,70,48);ctx.fillStyle="#b5a47a";ctx.fillRect(gx-28,gy-32,56,42);ctx.fillStyle="#4a4135";ctx.fillRect(gx-12,gy-4,24,16);ctx.fillStyle="#e9d39d";ctx.font="bold 13px Tahoma";ctx.textAlign="center";ctx.fillText("راه معبد",gx,gy-50);ctx.textAlign="start";
 }
}

function drawCaveEntrance(){
 const x=2080-camera.x,y=1450-camera.y;
 if(x<-115||x>viewW+115||y<-115||y>viewH+115)return;
 ctx.fillStyle="rgba(0,0,0,.28)";ctx.beginPath();ctx.ellipse(x,y+35,94,22,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#28312c";ctx.beginPath();ctx.moveTo(x-82,y+28);ctx.lineTo(x-78,y-22);ctx.lineTo(x-54,y-66);ctx.lineTo(x-20,y-86);ctx.lineTo(x+22,y-84);ctx.lineTo(x+62,y-58);ctx.lineTo(x+83,y-12);ctx.lineTo(x+88,y+29);ctx.closePath();ctx.fill();
 ctx.fillStyle="#68736a";ctx.beginPath();ctx.moveTo(x-70,y+22);ctx.lineTo(x-66,y-18);ctx.lineTo(x-45,y-53);ctx.lineTo(x-16,y-72);ctx.lineTo(x+19,y-70);ctx.lineTo(x+49,y-48);ctx.lineTo(x+69,y-10);ctx.lineTo(x+72,y+22);ctx.closePath();ctx.fill();
 ctx.fillStyle="#9aa18a";ctx.fillRect(x-54,y-46,17,7);ctx.fillRect(x+28,y-57,18,6);ctx.fillRect(x-75,y-7,12,6);ctx.fillRect(x+61,y-13,13,7);
 ctx.fillStyle="#111719";ctx.beginPath();ctx.moveTo(x-47,y+26);ctx.lineTo(x-42,y-16);ctx.lineTo(x-24,y-47);ctx.lineTo(x,y-58);ctx.lineTo(x+25,y-44);ctx.lineTo(x+43,y-12);ctx.lineTo(x+49,y+26);ctx.closePath();ctx.fill();
 ctx.fillStyle="#263a3c";ctx.fillRect(x-38,y+17,76,8);ctx.fillStyle="#4e6d68";ctx.fillRect(x-32,y+18,64,3);
 ctx.fillStyle="#76563b";ctx.fillRect(x-57,y-21,8,50);ctx.fillRect(x+49,y-21,8,50);ctx.fillStyle="#c29a62";ctx.fillRect(x-61,y-24,15,7);ctx.fillRect(x+46,y-24,15,7);
 ctx.fillStyle="#6ad5d0";ctx.fillRect(x-63,y-2,5,10);ctx.fillRect(x+58,y-2,5,10);ctx.fillStyle="#b6f3df";ctx.fillRect(x-62,y,3,4);ctx.fillRect(x+59,y,3,4);
 ctx.fillStyle="#d5c18c";ctx.font="bold 13px Tahoma";ctx.textAlign="center";ctx.fillText("غار جنگلی",x,y-100);ctx.textAlign="start";
}
function drawChest(){const x=CHEST_POS.x-camera.x,y=CHEST_POS.y-camera.y;if(x<-50||x>viewW+50||y<-50||y>viewH+50)return;ctx.fillStyle="rgba(12,12,10,.22)";ctx.fillRect(x-20,y+12,40,7);ctx.fillStyle="#684329";ctx.fillRect(x-19,y-12,38,25);ctx.fillStyle="#a97843";ctx.fillRect(x-17,y-10,34,8);ctx.fillStyle="#80532f";ctx.fillRect(x-17,y-1,34,12);ctx.fillStyle="#d6b66c";ctx.fillRect(x-3,y-5,6,9);ctx.fillStyle="#f1d994";ctx.fillRect(x-2,y-4,4,3);ctx.fillStyle="#f4e4bc";ctx.font="bold 11px Tahoma";ctx.textAlign="center";ctx.fillText("صندوق",x,y-20);ctx.textAlign="start";}
function draw() {
  ctx.clearRect(0, 0, viewW, viewH);
  if (templeMode||townMode) releaseGroundCaches();
  if(restaurantMode){drawRestaurantInterior();drawPlayer();return;}
  if(shopInteriorMode){drawShopInterior();drawPlayer();return;}
  if (templeMode) { drawTempleGround(); for(const e of templeEnemies){if(e.alive)drawTempleEnemy(e);} drawPlayer(); return; }
  if (homeInterior) { drawInterior(); drawPlayer(); return; }
  if(townMode){drawTown();drawTownPeople();drawPlayer();drawParticles();drawNightOverlay();return;}
  if(caveMode){drawCaveGround();drawCaveDetails();drawCaveObjects();}else {drawGround();drawForestWaterFx();drawAncientBridge();}
  if (!caveMode) { drawHouse(playerHome.x, playerHome.y, homeLevel, false); drawHouse(samanHome.x, samanHome.y, 1, true); drawChest(); drawLivestockPen(); drawFarmPlots(); drawFurnaces(); }
  for (const r of activeNodes()) {
    if (r.x < camera.x - 60 || r.x > camera.x + viewW + 60 || r.y < camera.y - 60 || r.y > camera.y + viewH + 60) continue;
    if (r.type === "tree") drawTree(r);
    else if (r.type === "stone") drawRock(r);
    else if(r.type==="crystal"){drawRock(r);let cx=r.x-camera.x,cy=r.y-camera.y;ctx.fillStyle="#73e5df";ctx.fillRect(cx-5,cy-22,10,20);ctx.fillRect(cx-10,cy-12,6,10);ctx.fillRect(cx+5,cy-10,6,8);}
    else if(r.type==="iron") drawIron(r);
    else if(r.type==="bush") drawFiberBush(r);
    else if(r.type==="sand") drawSandPile(r);
    else if(r.type==="marble") drawMarbleNode(r);
    else if(MINE_ORES[r.type]) drawOreNode(r);
  }
  const visibleEnemies = caveMode ? caveEnemies : enemies;
  for(const e of visibleEnemies){if(!e.alive&&!isForestBoarRenderable(e))continue;if(e.x<camera.x-60||e.x>camera.x+viewW+60||e.y<camera.y-60||e.y>camera.y+viewH+60)continue;if(e.kind==="slime")drawSlime(e);else if(e.kind==="mimic")drawMimic(e);else if(e.kind==="worm")drawWorm(e);else if(e.kind==="fairy")drawFairy(e);else if(e.kind==="forestBoar"&&isForestBoarRenderable(e))drawForestBoar(e);else if(e.alive)drawCrystalGuardian(e);}
  drawLootDrops();
  if(!caveMode) drawForestNpc();
  if(!caveMode){const sx=2310-camera.x,sy=900-camera.y;ctx.fillStyle="#65452c";ctx.fillRect(sx-4,sy-2,8,50);ctx.fillStyle="#b77b3e";ctx.fillRect(sx-43,sy-38,86,34);ctx.strokeStyle="#f0d49a";ctx.lineWidth=3;ctx.strokeRect(sx-43,sy-38,86,34);ctx.fillStyle="#fff0c2";ctx.font="bold 13px Tahoma";ctx.textAlign="center";ctx.fillText("شهر سبز",sx,sy-16);ctx.textAlign="start";}
  drawPlayer();
  drawParticles();
  drawNightOverlay();
  if (!caveMode) drawWeather();
  ctx.strokeStyle = "#d6f0a8"; ctx.lineWidth = 3;
  ctx.strokeRect(2-camera.x,2-camera.y,(caveMode?CAVE.w:WORLD.w)-4,(caveMode?CAVE.h:WORLD.h)-4);
  if(!caveMode){drawMineEntrance();}
  if(caveMode&&playerDebuffs.blind>0){ctx.fillStyle="rgba(8,10,20,.48)";ctx.fillRect(0,0,viewW,viewH);const g=ctx.createRadialGradient(viewW/2,viewH/2,Math.min(viewW,viewH)*.08,viewW/2,viewH/2,Math.max(viewW,viewH)*.62);g.addColorStop(0,"rgba(8,10,20,0)");g.addColorStop(1,"rgba(8,10,20,.72)");ctx.fillStyle=g;ctx.fillRect(0,0,viewW,viewH);}
}
function loop(time) {
  const dt = Math.min((time - lastTime) / 1000 || 0, 0.04);
  lastTime = time;
  update(dt);
  updateParticles(dt);
  // Clear without a transform first, then shake the complete game canvas as one layer.
  ctx.save();
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,viewW,viewH);
  if (screenShake > 0) ctx.translate((Math.random()-0.5)*screenShake,(Math.random()-0.5)*screenShake);
  draw();
  drawCombatTexts();
  ctx.restore();
  if (!$("mapPanel").hidden) drawWorldMap();
  requestAnimationFrame(loop);
}
$("restaurantBuyBtn").addEventListener("click",buyRestaurantFood);
$("closeRestaurant").addEventListener("click",()=>{$("restaurantPanel").hidden=true;syncXpPanel();});
$("restaurantExitBtn").addEventListener("click",leaveRestaurant);
if(mineMode)buildMineFloor(mineFloor,{arrive:"keep"});
updateUI();
updateHotbar();
syncXpPanel();
showToast("روی زمین بزن تا حرکت کنی؛ روی منابع بزن تا خودکار جمع‌آوری کنی 🌿");
requestAnimationFrame(loop);
addEventListener("pagehide", saveQuietly);
})();
// Stage 29 final validation marker: carpenter, merchant, furniture and backpack progression.

// Stage 30: five-floor ancient temple with persistent seals and guardians.