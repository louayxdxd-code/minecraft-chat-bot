const mineflayer = require('mineflayer');
const { pathfinder, Movements } = require('mineflayer-pathfinder');
const pvp = require('mineflayer-pvp').plugin;
const Vec3 = require('vec3');

// 1. إعدادات الاتصال بالسيرفر (عدّل البيانات هنا)
const bot = mineflayer.createBot({
  host: 'loueyxd.aternos.me', // مثال: myserver.aternos.me
  port: 25565,                             // عدّل البورت إذا كان مختلفاً في Aternos
  username: 'jake',                    // اسم البوت في اللعبة
  version: false                           // يكتشف إصدار السيرفر تلقائياً
});

// تفعيل إضافات الحركة والقتال
bot.loadPlugin(pathfinder);
bot.loadPlugin(pvp);

bot.once('spawn', () => {
  const defaultMove = new Movements(bot);
  bot.pathfinder.setMovements(defaultMove);
  console.log('البوت دخل السيرفر بنجاح وجاهز لتلقي الأوامر!');
});

// 2. الاستماع لأوامر الشات
bot.on('chat', async (username, message) => {
  if (username === bot.username) return;

  const args = message.split(' ');
  const command = args[0].toLowerCase();

  // --- أمر القتال: !اقتل [اسم اللاعب أو الوحش] ---
  if (command === '!اقتل' || command === '!kill') {
    const targetName = args[1];
    if (!targetName) {
      bot.chat('يرجى تحديد اسم الهدف. مثال: !اقتل Zombie');
      return;
    }

    const target = bot.nearestEntity(entity => 
      (entity.username === targetName || entity.name === targetName) && entity !== bot.entity
    );

    if (!target) {
      bot.chat(`لم أجد ${targetName} بالقرب مني.`);
      return;
    }

    bot.chat(`جاري الهجوم على ${targetName}!`);
    bot.pvp.attack(target);
  }

  // --- أمر إيقاف القتال: !توقف ---
  if (command === '!توقف' || command === '!stop') {
    bot.pvp.stop();
    bot.pathfinder.setGoal(null);
    bot.chat('تم إيقاف القتال والحركة.');
  }

  // --- أمر البناء: !ابني ---
  if (command === '!ابني' || command === '!build') {
    const player = bot.players[username];
    if (!player || !player.entity) {
      bot.chat('يجب أن أراك لأبني بجانبك!');
      return;
    }

    const blockItem = bot.inventory.items().find(item => 
      item.name.includes('dirt') || item.name.includes('stone') || item.name.includes('planks')
    );
    
    if (!blockItem) {
      bot.chat('لا أملك أي بلوكات في حقيبتي للبناء!');
      return;
    }

    try {
      await bot.equip(blockItem, 'hand');
      const targetPos = player.entity.position.offset(1, 0, 0).floored();
      const referenceBlock = bot.blockAt(targetPos.offset(0, -1, 0));

      if (referenceBlock && referenceBlock.name !== 'air') {
        await bot.placeBlock(referenceBlock, new Vec3(0, 1, 0));
        bot.chat('تم وضع البلوكة!');
      } else {
        bot.chat('لا توجد أرضية صلبة للبناء عليها هنا.');
      }
    } catch (err) {
      bot.chat('حدث خطأ أثناء محاولة البناء.');
    }
  }
});

// طباعة أي خطأ أو طرد من السيرفر لمعرفة السبب
bot.on('kicked', console.log);
bot.on('error', console.log);
