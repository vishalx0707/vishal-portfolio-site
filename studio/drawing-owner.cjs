const {randomBytes, createHmac, timingSafeEqual} = require('node:crypto');

// Each browser keeps one opaque, HttpOnly secret. The store only gets a
// per-drawing verifier. Names and public IDs are never proof of ownership.
module.exports = function drawingOwner(req, res, secure = true) {
  const name = secure ? '__Host-drawboard' : 'drawboard-local';
  const cookie = (req.headers.cookie || '').split(';').map(s => s.trim())
    .find(s => s.startsWith(name + '='));
  const value = cookie?.slice(name.length + 1);
  const key = /^[a-f0-9]{64}$/.test(value) ? value : null;
  const verifier = (secret,id) => createHmac('sha256',secret).update(id).digest('hex');

  function owns(entry) {
    if (!key || !entry || !/^[a-f0-9]{64}$/.test(entry.owner)) return false;
    return timingSafeEqual(Buffer.from(entry.owner),Buffer.from(verifier(key,entry.id)));
  }

  return {
    hasKey:!!key,
    owns,
    sign(entry) {
      const secret = key || randomBytes(32).toString('hex');
      return {
        stored: {...entry,owner:verifier(secret,entry.id)},
        remember() {
          res.setHeader('Set-Cookie',name+'='+secret+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=34560000'+(secure?'; Secure':''));
        }
      };
    },
    visible(entry,page) {
      const {owner,...drawing} = entry;
      if (owns(entry)) {
        drawing.canDelete = true;
        if (page) drawing.page = page;
      }
      return drawing;
    }
  };
};
