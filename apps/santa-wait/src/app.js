(function () {
  'use strict';
  const byId = function (id) { return document.getElementById(id); };
  const wishes = [
    ['一个不用设闹钟的早晨', '圣诞赖床券', '明早路过你家，铃铛也不响。'],
    ['和朋友碰面的一个周末', '周末见面券', '我把周末留白了，够你们从午饭聊到天黑。'],
    ['让我家猫主动抱我一次', '猫猫拥抱券', '它说可以。不过这次，要让它先伸爪。']
  ];
  const tool = window.xhs && window.xhs.miniTool;
  let version = 0;
  let busy = false;

  function showPage(page) {
    ['arrival', 'wishes', 'gift'].forEach(function (id) { byId(id).hidden = id !== page; });
    byId('folio').classList.toggle('compact', page !== 'arrival');
    const heading = byId(page).querySelector('h2');
    (heading || byId('call')).focus();
  }

  function lines(ctx, text, maxWidth) {
    const result = [];
    let line = '';
    for (const character of text) {
      if (line && ctx.measureText(line + character).width > maxWidth) {
        result.push(line);
        line = '';
      }
      line += character;
    }
    result.push(line);
    return result;
  }

  function drawTicket(wish, title, reply) {
    const canvas = byId('ticket');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8efd7';
    ctx.fillRect(0, 0, 680, 470);
    ctx.strokeStyle = '#b09a74';
    ctx.lineWidth = 2;
    ctx.strokeRect(13, 13, 654, 444);
    ctx.strokeRect(19, 19, 642, 432);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#945043';
    ctx.font = '23px serif';
    ctx.fillText('✦   圣 诞 夜   ✦', 340, 73);
    ctx.fillStyle = '#423d38';
    ctx.font = 'bold 40px serif';
    ctx.fillText(title, 340, 134);
    ctx.fillStyle = '#695849';
    ctx.font = '24px serif';
    lines(ctx, '我想要 · ' + wish, 550).forEach(function (line, index) {
      ctx.fillText(line, 340, 188 + index * 31);
    });
    ctx.fillStyle = '#783f38';
    ctx.font = 'bold 34px serif';
    lines(ctx, reply, 540).forEach(function (line, index) {
      ctx.fillText(line, 340, 296 + index * 44);
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = '#756753';
    ctx.font = '22px serif';
    ctx.fillText('圣诞老人 手书', 57, 410);
    ctx.save();
    ctx.translate(574, 390);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#a75846';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#a75846';
    [-1, 1].forEach(function (side) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(3, 13);
      ctx.bezierCurveTo(2, -2, 7, -17, 12, -20);
      ctx.bezierCurveTo(26, -1, 19, 20, 3, 13);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
    canvas.setAttribute('aria-label', [title, wish, reply].join('。'));
  }

  function receive(gift) {
    drawTicket(gift[0], gift[1], gift[2]);
    byId('status').textContent = '';
    showPage('gift');
    updateActions();
  }

  function canUse(method, minimum) {
    return tool && typeof tool[method] === 'function' && version >= minimum;
  }

  function updateActions() {
    byId('send').hidden = byId('invite').hidden = !canUse('share', 9530);
    byId('save').hidden = !canUse('saveImageToPhotosAlbum', 9420);
    if (!byId('gift').hidden && byId('send').hidden && byId('save').hidden) {
      byId('status').textContent = '可截图留念。在支持的小红书版本中打开，还能分享礼物。';
    }
  }

  async function nativeAction(kind) {
    if (busy) return;
    busy = true;
    const controls = byId('actions').querySelectorAll('button');
    controls.forEach(function (b) { b.disabled = true; });
    byId('status').textContent = '';
    try {
      if (kind === 'save') {
        await tool.saveImageToPhotosAlbum({filePath: byId('ticket').toDataURL('image/png')});
        byId('status').textContent = '礼物图已保存到相册。';
      } else {
        const options = kind === 'invite' ? {type: 'card'} :
          {type: 'image', image_resource: byId('ticket').toDataURL('image/png')};
        await tool.share(options);
      }
    } catch (error) {
      byId('status').textContent = kind === 'save' ? '保存未完成，可检查相册权限或截图留念。' :
        error && Number(error.errCode) === 15503 ? '今天的分享次数已用完，可以保存礼物图。' :
          '分享未打开，请在小红书全屏小工具中重试。';
    } finally {
      busy = false;
      controls.forEach(function (b) { b.disabled = false; });
    }
  }

  function readVersion(options) {
    const value = options && options.miniToolEnv && options.miniToolEnv.buildVersion;
    return /^[1-9]\d{6,}$/.test(String(value)) ? Math.floor(Number(value) / 1000) : 0;
  }
  async function checkHost() {
    version = readVersion(window.xhs && window.xhs.launchOptions);
    if (!version && tool && typeof tool.getLaunchOptions === 'function') {
      try { version = readVersion(await tool.getLaunchOptions()); } catch (error) { version = 0; }
    }
    updateActions();
  }

  wishes.forEach(function (gift) {
    const button = document.createElement('button');
    button.className = 'choice';
    button.textContent = gift[0];
    button.addEventListener('click', function () { receive(gift); });
    byId('choices').appendChild(button);
  });
  byId('call').addEventListener('click', function () { showPage('wishes'); });
  byId('custom-toggle').addEventListener('click', function () {
    byId('custom').hidden = false;
    byId('message').focus();
  });
  byId('custom').addEventListener('submit', function (event) {
    event.preventDefault();
    const input = byId('message');
    const wish = input.value.trim();
    if (!wish) {
      input.setCustomValidity('先写下你的愿望吧。');
      input.reportValidity();
      return;
    }
    receive([wish, '圣诞心愿券', '你的心愿我收好啦。愿好事悄悄来到你身边。']);
  });
  byId('message').addEventListener('input', function () { this.setCustomValidity(''); });
  ['save', 'send', 'invite'].forEach(function (id) {
    byId(id).addEventListener('click', function () { nativeAction(id); });
  });
  byId('again').addEventListener('click', function () {
    byId('message').value = '';
    byId('message').setCustomValidity('');
    byId('custom').hidden = true;
    showPage('arrival');
  });
  byId('boot').hidden = true;
  byId('call').disabled = false;
  checkHost();
}());
