const { test } = require('node:test');
const assert = require('node:assert/strict');
const { localBackend } = require('../.test-build/services/backend');
const { preferences, read, write } = require('../.test-build/services/local');
const { chooseTexture, loadTexture, replaceTexture } = require('../.test-build/services/dice-texture');

test('default adapter rejects without making any request', async () => {
  global.wx = {request: () => assert.fail('unexpected network request')};
  await assert.rejects(localBackend().health(), /未启用/);
});
test('enabled adapter uses loopback, unwraps data and reports errors', async () => {
  const backend = localBackend(true);
  global.wx = {request(options) {
    assert.equal(options.url, 'http://127.0.0.1:8080/api/rules/A');
    assert.equal(options.method, 'PUT');
    assert.deepEqual(options.data, {title:'邀请',description:'分享一件趣事'});
    options.success({statusCode:200,data:{code:0,data:{rank:'A',...options.data}}});
  }};
  const rule = {rank:'A',title:'邀请',description:'分享一件趣事'};
  assert.deepEqual(await backend.saveRule(rule), rule);
  global.wx.request = options => options.fail();
  await assert.rejects(backend.health(), /无法连接/);
});
test('preferences validate cached values and persist locally', () => {
  const cache = new Map([['jaybox:v1:preferences',{mode:'bad',sound:7}]]);
  global.wx = {getStorageSync:key=>cache.get(key),setStorageSync:(key,value)=>cache.set(key,value)};
  assert.deepEqual(preferences(), {mode:'system',sound:false,haptic:true});
  write('preferences', {mode:'dark',sound:true,haptic:false});
  assert.deepEqual(read('preferences'), cache.get('jaybox:v1:preferences'));
});
test('storage failure keeps the running game available', () => {
  let warnings=0;
  global.wx = {setStorageSync(){throw Error('quota')},showToast(){warnings++}};
  write('storage-fallback', {cursor:3});
  write('storage-fallback', {cursor:4});
  assert.deepEqual(read('storage-fallback'),{cursor:4});
  assert.equal(warnings,1);
});

test('cup artwork is replaced locally and rolled back on storage errors', () => {
  const files = new Map([['/tmp/photo', 'image']]);
  let saved = '';
  let writable = true;
  global.wx = {
    env: {USER_DATA_PATH:'/user'},
    getStorageSync: () => saved,
    setStorageSync(_key, value) {
      if (!writable) throw new Error('quota');
      saved = value;
    },
    getFileSystemManager: () => ({
      copyFileSync: (src, dst) => files.set(dst, files.get(src)),
      unlinkSync: path => files.delete(path),
      accessSync(path) { if (!files.has(path)) throw new Error('missing'); }
    })
  };
  const image = {path:'/tmp/photo',extension:'png'};
  const original = replaceTexture(image);
  assert.equal(loadTexture(),original);
  writable = false;
  assert.throws(() => replaceTexture(image), /quota/);
  assert.equal(loadTexture(),original);
  assert.deepEqual([...files.keys()], ['/tmp/photo', original]);
  writable = true;
  assert.equal(replaceTexture(null),'');
  assert.equal(loadTexture(),'');
  assert.deepEqual([...files.keys()], ['/tmp/photo']);
});

test('cup artwork picker allows local JPEG, rejects unsuitable files and handles cancellation', async () => {
  let size = 500;
  let type = 'jpeg';
  global.wx = {
    chooseMedia(options) {
      assert.deepEqual(options.sourceType, ['album']);
      options.success({tempFiles:[{size,tempFilePath:'/tmp/photo'}]});
    },
    getImageInfo: options => options.success({type})
  };
  assert.deepEqual(await chooseTexture(), {path:'/tmp/photo',extension:'jpg'});
  type = 'gif';
  await assert.rejects(chooseTexture(), /Unsupported/);
  size = 6 * 1024 * 1024;
  await assert.rejects(chooseTexture(), /oversized/);
  wx.chooseMedia = options => options.fail({errMsg:'chooseMedia:fail cancel'});
  assert.equal(await chooseTexture(),null);
});
