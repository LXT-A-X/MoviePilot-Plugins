import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { _ as _export_sfc, c as client, i as installBridge, a as isNativeHost, o as onHostEvent, n as notifyMounted, b as isShellHost, d as closePlugin, r as reportBack } from './_plugin-vue_export-helper-BGDhcPVA.js';
import { p as progress, a as playing, v as volume, c as current, d as duration, e as cachedLyrics, f as fetchLyrics, b as prev, t as toggle, n as next, g as playMode, q as queue, h as currentIndex, i as getExistingAudio, s as seekTo, j as stop, k as clearPlaybackState, l as play, m as getAudio, r as resumeWithFade, o as pauseWithFade, D as DEFAULT_BANDS, u as flatGains, w as bandLayout, x as supportsNativeSpectrum, y as buffered, z as setNativeNowPlayingExtra, A as initNativeAudio, B as supportsLyricOverlay, C as onNativeLyricOverlayAction, E as syncNativeStatus, F as setPluginApi, G as nativePlaying, H as updateMediaSession, I as fallbackTranscode, J as hideNativeLyricOverlay, K as setKeepScreenOn, L as canNext, M as BAND_COUNTS, N as nativeSetNowPlaying, O as nativeArtworkUrl, P as updateNativeLyricOverlay, Q as saveProgressNow, R as mediaSessionEnabled, S as setFadeSettings, T as normalizeBands, U as applyEqualizerSettings, V as getNativeSpectrum, W as nativeClearNowPlaying, X as nativeSpectrumActive, Y as warmUpAnalyser, Z as MAX_GAIN, _ as getAnalyserBundleIfReady, $ as activateNativeSpectrum, a0 as requestMicrophoneAccess, a1 as setNativeLikeHandler, a2 as setNativeActionHandler, a3 as setToastHandler, a4 as setCastRouter } from './playback-DilfCeWL.js';
import { S as SettingsPanel } from './SettingsPanel-D0_oii0S.js';

//#region src/zlib/trees.mjs
function zero$1(buf) {
	let len = buf.length;
	while (--len >= 0) buf[len] = 0;
}
var LENGTH_CODES = 29;
var D_CODES = 30;
var DIST_CODE_LEN = 512;
var static_ltree = new Array(288 * 2);
zero$1(static_ltree);
var static_dtree = new Array(D_CODES * 2);
zero$1(static_dtree);
var _dist_code = new Array(DIST_CODE_LEN);
zero$1(_dist_code);
var _length_code = new Array(256);
zero$1(_length_code);
var base_length = new Array(LENGTH_CODES);
zero$1(base_length);
var base_dist = new Array(D_CODES);
zero$1(base_dist);
//#endregion
//#region src/zlib/crc32.mjs
var makeTable = () => {
	const table = new Uint32Array(256 * 8);
	let c;
	for (let n = 0; n < 256; n++) {
		c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
		table[n] = c;
	}
	for (let n = 0; n < 256; n++) {
		c = table[n];
		for (let k = 256; k < 256 * 8; k += 256) {
			c = table[c & 255] ^ c >>> 8;
			table[k + n] = c;
		}
	}
	return table;
};
makeTable();

//#region src/utils.ts
const createLine = (line) => ({
	words: [],
	translatedLyric: "",
	romanLyric: "",
	isBG: false,
	isDuet: false,
	startTime: 0,
	endTime: 0,
	...line
});
const createWord = (word) => ({
	startTime: 0,
	endTime: 0,
	word: "",
	...word
});
/**
* 将一个时间戳的分、秒、毫秒三段文本转换为毫秒。
*
* 毫秒段可以省略，省略时按 `0` 计；
* 毫秒不足三位时视为在后位省略了 `0`，即 `.1` 为 100 毫秒、`.02` 为 20 毫秒；
* 超过三位的部分直接截断。
*/
const parseTimestampParts = (minStr, secStr, msStr = "") => parseInt(minStr, 10) * 6e4 + parseInt(secStr, 10) * 1e3 + parseInt(`${msStr}000`.slice(0, 3), 10);
/**
* LRC 家族时间戳可表示的最大值，即 `999:59.999`
*
* 时间戳的分钟为 1 至 3 位、秒为 1 至 2 位、毫秒为 1 至 6 位，
* 因此能写出来又读得回来的最大时间就到这里
*/
const MAX_LRC_TIMESTAMP = parseTimestampParts("999", "59", "999");
//#endregion
//#region src/formats/eqrc/constants.ts
/**
* @internal
* @module constants
* @description
* 包含了所有 `custom_des` 模块所需的常量数据。
*/
const KEY_1 = new TextEncoder().encode("!@#)(*$%");
const KEY_2 = new TextEncoder().encode("123ZXC!@");
const KEY_3 = new TextEncoder().encode("!@#)(NHL");
const S_BOXES = [
	[
		14,
		4,
		13,
		1,
		2,
		15,
		11,
		8,
		3,
		10,
		6,
		12,
		5,
		9,
		0,
		7,
		0,
		15,
		7,
		4,
		14,
		2,
		13,
		1,
		10,
		6,
		12,
		11,
		9,
		5,
		3,
		8,
		4,
		1,
		14,
		8,
		13,
		6,
		2,
		11,
		15,
		12,
		9,
		7,
		3,
		10,
		5,
		0,
		15,
		12,
		8,
		2,
		4,
		9,
		1,
		7,
		5,
		11,
		3,
		14,
		10,
		0,
		6,
		13
	],
	[
		15,
		1,
		8,
		14,
		6,
		11,
		3,
		4,
		9,
		7,
		2,
		13,
		12,
		0,
		5,
		10,
		3,
		13,
		4,
		7,
		15,
		2,
		8,
		15,
		12,
		0,
		1,
		10,
		6,
		9,
		11,
		5,
		0,
		14,
		7,
		11,
		10,
		4,
		13,
		1,
		5,
		8,
		12,
		6,
		9,
		3,
		2,
		15,
		13,
		8,
		10,
		1,
		3,
		15,
		4,
		2,
		11,
		6,
		7,
		12,
		0,
		5,
		14,
		9
	],
	[
		10,
		0,
		9,
		14,
		6,
		3,
		15,
		5,
		1,
		13,
		12,
		7,
		11,
		4,
		2,
		8,
		13,
		7,
		0,
		9,
		3,
		4,
		6,
		10,
		2,
		8,
		5,
		14,
		12,
		11,
		15,
		1,
		13,
		6,
		4,
		9,
		8,
		15,
		3,
		0,
		11,
		1,
		2,
		12,
		5,
		10,
		14,
		7,
		1,
		10,
		13,
		0,
		6,
		9,
		8,
		7,
		4,
		15,
		14,
		3,
		11,
		5,
		2,
		12
	],
	[
		7,
		13,
		14,
		3,
		0,
		6,
		9,
		10,
		1,
		2,
		8,
		5,
		11,
		12,
		4,
		15,
		13,
		8,
		11,
		5,
		6,
		15,
		0,
		3,
		4,
		7,
		2,
		12,
		1,
		10,
		14,
		9,
		10,
		6,
		9,
		0,
		12,
		11,
		7,
		13,
		15,
		1,
		3,
		14,
		5,
		2,
		8,
		4,
		3,
		15,
		0,
		6,
		10,
		10,
		13,
		8,
		9,
		4,
		5,
		11,
		12,
		7,
		2,
		14
	],
	[
		2,
		12,
		4,
		1,
		7,
		10,
		11,
		6,
		8,
		5,
		3,
		15,
		13,
		0,
		14,
		9,
		14,
		11,
		2,
		12,
		4,
		7,
		13,
		1,
		5,
		0,
		15,
		10,
		3,
		9,
		8,
		6,
		4,
		2,
		1,
		11,
		10,
		13,
		7,
		8,
		15,
		9,
		12,
		5,
		6,
		3,
		0,
		14,
		11,
		8,
		12,
		7,
		1,
		14,
		2,
		13,
		6,
		15,
		0,
		9,
		10,
		4,
		5,
		3
	],
	[
		12,
		1,
		10,
		15,
		9,
		2,
		6,
		8,
		0,
		13,
		3,
		4,
		14,
		7,
		5,
		11,
		10,
		15,
		4,
		2,
		7,
		12,
		9,
		5,
		6,
		1,
		13,
		14,
		0,
		11,
		3,
		8,
		9,
		14,
		15,
		5,
		2,
		8,
		12,
		3,
		7,
		0,
		4,
		10,
		1,
		13,
		11,
		6,
		4,
		3,
		2,
		12,
		9,
		5,
		15,
		10,
		11,
		14,
		1,
		7,
		6,
		0,
		8,
		13
	],
	[
		4,
		11,
		2,
		14,
		15,
		0,
		8,
		13,
		3,
		12,
		9,
		7,
		5,
		10,
		6,
		1,
		13,
		0,
		11,
		7,
		4,
		9,
		1,
		10,
		14,
		3,
		5,
		12,
		2,
		15,
		8,
		6,
		1,
		4,
		11,
		13,
		12,
		3,
		7,
		14,
		10,
		15,
		6,
		8,
		0,
		5,
		9,
		2,
		6,
		11,
		13,
		8,
		1,
		4,
		10,
		7,
		9,
		5,
		0,
		15,
		14,
		2,
		3,
		12
	],
	[
		13,
		2,
		8,
		4,
		6,
		15,
		11,
		1,
		10,
		9,
		3,
		14,
		5,
		0,
		12,
		7,
		1,
		15,
		13,
		8,
		10,
		3,
		7,
		4,
		12,
		5,
		6,
		11,
		0,
		14,
		9,
		2,
		7,
		11,
		4,
		1,
		9,
		12,
		14,
		2,
		0,
		6,
		10,
		13,
		15,
		3,
		5,
		8,
		2,
		1,
		14,
		7,
		4,
		10,
		8,
		13,
		15,
		12,
		9,
		0,
		3,
		5,
		6,
		11
	]
];
const P_BOX = [
	16,
	7,
	20,
	21,
	29,
	12,
	28,
	17,
	1,
	15,
	23,
	26,
	5,
	18,
	31,
	10,
	2,
	8,
	24,
	14,
	32,
	27,
	3,
	9,
	19,
	13,
	30,
	6,
	22,
	11,
	4,
	25
];
const E_BOX_TABLE = [
	32,
	1,
	2,
	3,
	4,
	5,
	4,
	5,
	6,
	7,
	8,
	9,
	8,
	9,
	10,
	11,
	12,
	13,
	12,
	13,
	14,
	15,
	16,
	17,
	16,
	17,
	18,
	19,
	20,
	21,
	20,
	21,
	22,
	23,
	24,
	25,
	24,
	25,
	26,
	27,
	28,
	29,
	28,
	29,
	30,
	31,
	32,
	1
];
const KEY_RND_SHIFT = [
	1,
	1,
	2,
	2,
	2,
	2,
	2,
	2,
	1,
	2,
	2,
	2,
	2,
	2,
	2,
	1
];
const KEY_PERM_C = [
	56,
	48,
	40,
	32,
	24,
	16,
	8,
	0,
	57,
	49,
	41,
	33,
	25,
	17,
	9,
	1,
	58,
	50,
	42,
	34,
	26,
	18,
	10,
	2,
	59,
	51,
	43,
	35
];
const KEY_PERM_D = [
	62,
	54,
	46,
	38,
	30,
	22,
	14,
	6,
	61,
	53,
	45,
	37,
	29,
	21,
	13,
	5,
	60,
	52,
	44,
	36,
	28,
	20,
	12,
	4,
	27,
	19,
	11,
	3
];
const KEY_COMPRESSION = [
	13,
	16,
	10,
	23,
	0,
	4,
	2,
	27,
	14,
	5,
	20,
	9,
	22,
	18,
	11,
	3,
	25,
	7,
	15,
	6,
	26,
	19,
	12,
	1,
	40,
	51,
	30,
	36,
	46,
	54,
	29,
	39,
	50,
	44,
	32,
	47,
	43,
	48,
	38,
	55,
	33,
	52,
	45,
	41,
	49,
	35,
	28,
	31
];
//#endregion
//#region src/formats/eqrc/custom-des.ts
/**
* @internal
* @module custom_des
* @description
* 本模块包含了为解密 QRC 歌词而移植的、非标准的类 DES 算法的底层实现。
*
* <h2>
* <strong>警告：该 DES 实现并非标准实现！</strong>
* </h2>
*
* 它是结构类似DES的、但完全私有的分组密码算法。
* 本实现仅用于 QRC 歌词解密，不应用于实际安全目的。
*/
/**
* 从8字节密钥中根据置换表提取位，生成一个 BigInt。
*
* 这个函数对应原始C代码中的天书BITNUM宏，模拟 QQ 音乐特有的非标准的字节序处理方式。
* 其将 8 字节密钥视为两个独立的、小端序的32位整数拼接而成。
*
* 例如，要读取第0位（MSB），它实际访问的是 `key[3]` 的最高位。
* 要读取第31位，它访问的是 `key[0]` 的最低位。
*
* @param key 8字节的密钥 Uint8Array
* @param table 0-based 的位索引置换表
*/
function permuteFromKeyBytes(key, table) {
	let output = 0n;
	let currentBitMask = 1n << BigInt(table.length - 1);
	for (let i = 0; i < table.length; i++) {
		const pos = table[i];
		const wordIndex = pos >> 5;
		const bitInWord = pos & 31;
		const byteInWord = bitInWord >> 3;
		const bitInByte = bitInWord & 7;
		if (key[wordIndex * 4 + 3 - byteInWord] >> 7 - bitInByte & 1) output |= currentBitMask;
		currentBitMask >>= 1n;
	}
	return output;
}
/**
* 对一个存储在 BigInt 中的28位密钥部分进行循环左移。
* @param value 包含28位数据的高位的 BigInt
* @param amount 左移的位数
*/
function rotateLeft28Bit(value, amount) {
	const BITS_28_MASK = 4294967280n;
	const val = value & BITS_28_MASK;
	return (val << BigInt(amount) | val >> BigInt(28 - amount)) & BITS_28_MASK;
}
/**
* DES 密钥调度算法。
* 从一个64位的主密钥（实际使用56位，每字节的最低位是奇偶校验位，被忽略）
* 生成16个48位的轮密钥。
*
* @param key 8字节的DES密钥
* @param mode 加密或解密模式
*/
function keySchedule(key, mode) {
	const schedule = /* @__PURE__ */ new Int32Array(32);
	const c0 = permuteFromKeyBytes(key, KEY_PERM_C);
	const d0 = permuteFromKeyBytes(key, KEY_PERM_D);
	let c = c0 << 4n;
	let d = d0 << 4n;
	for (let i = 0; i < 16; i++) {
		const shift = KEY_RND_SHIFT[i];
		c = rotateLeft28Bit(c, shift);
		d = rotateLeft28Bit(d, shift);
		const toGen = mode === 1 ? 15 - i : i;
		let subkey48bit = 0n;
		for (let k = 0; k < KEY_COMPRESSION.length; k++) {
			const pos = KEY_COMPRESSION[k];
			if ((pos < 28 ? c >> BigInt(31 - pos) & 1n : d >> BigInt(31 - (pos - 27)) & 1n) === 1n) subkey48bit |= 1n << BigInt(47 - k);
		}
		const b5 = Number(subkey48bit >> 40n & 255n);
		const b4 = Number(subkey48bit >> 32n & 255n);
		const b3 = Number(subkey48bit >> 24n & 255n);
		const high24 = b5 << 16 | b4 << 8 | b3;
		const b2 = Number(subkey48bit >> 16n & 255n);
		const b1 = Number(subkey48bit >> 8n & 255n);
		const b0 = Number(subkey48bit & 255n);
		const low24 = b2 << 16 | b1 << 8 | b0;
		schedule[toGen * 2] = high24;
		schedule[toGen * 2 + 1] = low24;
	}
	return schedule;
}
const IP_RULE = [
	34,
	42,
	50,
	58,
	2,
	10,
	18,
	26,
	36,
	44,
	52,
	60,
	4,
	12,
	20,
	28,
	38,
	46,
	54,
	62,
	6,
	14,
	22,
	30,
	40,
	48,
	56,
	64,
	8,
	16,
	24,
	32,
	33,
	41,
	49,
	57,
	1,
	9,
	17,
	25,
	35,
	43,
	51,
	59,
	3,
	11,
	19,
	27,
	37,
	45,
	53,
	61,
	5,
	13,
	21,
	29,
	39,
	47,
	55,
	63,
	7,
	15,
	23,
	31
];
const INV_IP_RULE = [
	37,
	5,
	45,
	13,
	53,
	21,
	61,
	29,
	38,
	6,
	46,
	14,
	54,
	22,
	62,
	30,
	39,
	7,
	47,
	15,
	55,
	23,
	63,
	31,
	40,
	8,
	48,
	16,
	56,
	24,
	64,
	32,
	33,
	1,
	41,
	9,
	49,
	17,
	57,
	25,
	34,
	2,
	42,
	10,
	50,
	18,
	58,
	26,
	35,
	3,
	43,
	11,
	51,
	19,
	59,
	27,
	36,
	4,
	44,
	12,
	52,
	20,
	60,
	28
];
const IP_LEFT_TABLE = /* @__PURE__ */ new Int32Array(2048);
const IP_RIGHT_TABLE = /* @__PURE__ */ new Int32Array(2048);
const INV_IP_LEFT_TABLE = /* @__PURE__ */ new Int32Array(2048);
const INV_IP_RIGHT_TABLE = /* @__PURE__ */ new Int32Array(2048);
function generatePermutationTables() {
	const applyPermutation = (input, rule) => {
		let output = 0n;
		for (let i = 0; i < 64; i++) {
			const srcBit1Based = rule[i];
			if (input >> BigInt(64 - srcBit1Based) & 1n) output |= 1n << BigInt(63 - i);
		}
		return output;
	};
	for (let bytePos = 0; bytePos < 8; bytePos++) for (let byteVal = 0; byteVal < 256; byteVal++) {
		const permuted = applyPermutation(BigInt(byteVal) << BigInt(56 - bytePos * 8), IP_RULE);
		const idx = bytePos << 8 | byteVal;
		IP_LEFT_TABLE[idx] = Number(permuted >> 32n & 4294967295n);
		IP_RIGHT_TABLE[idx] = Number(permuted & 4294967295n);
	}
	for (let blockPos = 0; blockPos < 8; blockPos++) for (let blockVal = 0; blockVal < 256; blockVal++) {
		const permuted = applyPermutation(BigInt(blockVal) << BigInt(56 - blockPos * 8), INV_IP_RULE);
		const idx = blockPos << 8 | blockVal;
		INV_IP_LEFT_TABLE[idx] = Number(permuted >> 32n & 4294967295n);
		INV_IP_RIGHT_TABLE[idx] = Number(permuted & 4294967295n);
	}
}
generatePermutationTables();
/**
* 计算 DES S-盒的查找索引。
* @param a 一个包含6位数据的 u8
*/
function calculateSboxIndex(a) {
	return a & 32 | (a & 31) >> 1 | (a & 1) << 4;
}
/**
* 对一个 32 位整数应用非标准的 P 盒置换规则。
* @param input S-盒代换后的 32 位中间结果
*/
function applyQqPboxPermutation(input) {
	let output = 0;
	for (let i = 0; i < 32; i++) {
		const sourceBit1Based = P_BOX[i];
		const destBitMask = 1 << 31 - i;
		if ((input & 1 << 32 - sourceBit1Based) !== 0) output |= destBitMask;
	}
	return output;
}
const SP_TABLE = /* @__PURE__ */ new Int32Array(512);
/**
* 生成 S-P 盒合并查找表以提高性能。
*/
function generateSpTables() {
	for (let sBoxIdx = 0; sBoxIdx < 8; sBoxIdx++) for (let sBoxInput = 0; sBoxInput < 64; sBoxInput++) {
		const sBoxIndex = calculateSboxIndex(sBoxInput);
		const prePBoxVal = S_BOXES[sBoxIdx][sBoxIndex] << 28 - sBoxIdx * 4;
		SP_TABLE[sBoxIdx << 6 | sBoxInput] = applyQqPboxPermutation(prePBoxVal);
	}
}
generateSpTables();
const EBOX_HIGH_TABLE = /* @__PURE__ */ new Int32Array(1024);
const EBOX_LOW_TABLE = /* @__PURE__ */ new Int32Array(1024);
function generateEBoxTables() {
	for (let chunkIdx = 0; chunkIdx < 4; chunkIdx++) {
		const shiftIn32 = (3 - chunkIdx) * 8;
		for (let byteVal = 0; byteVal < 256; byteVal++) {
			let high24 = 0;
			let low24 = 0;
			const input = byteVal << shiftIn32;
			for (let i = 0; i < 24; i++) if (input >>> 32 - E_BOX_TABLE[i] & 1) high24 |= 1 << 23 - i;
			for (let i = 24; i < 48; i++) if (input >>> 32 - E_BOX_TABLE[i] & 1) low24 |= 1 << 47 - i;
			const tableIdx = chunkIdx << 8 | byteVal;
			EBOX_HIGH_TABLE[tableIdx] = high24;
			EBOX_LOW_TABLE[tableIdx] = low24;
		}
	}
}
generateEBoxTables();
/**
* DES 的 F 函数。
*/
function fFunction(state, keyHigh24, keyLow24) {
	const b0 = state >>> 24 & 255;
	const b1 = state >>> 16 & 255;
	const b2 = state >>> 8 & 255;
	const b3 = state & 255;
	const eboxHigh24 = EBOX_HIGH_TABLE[b0] | EBOX_HIGH_TABLE[256 | b1] | EBOX_HIGH_TABLE[512 | b2] | EBOX_HIGH_TABLE[768 | b3];
	const eboxLow24 = EBOX_LOW_TABLE[b0] | EBOX_LOW_TABLE[256 | b1] | EBOX_LOW_TABLE[512 | b2] | EBOX_LOW_TABLE[768 | b3];
	const xorHigh24 = eboxHigh24 ^ keyHigh24;
	const xorLow24 = eboxLow24 ^ keyLow24;
	return SP_TABLE[xorHigh24 >>> 18 & 63] | SP_TABLE[64 | xorHigh24 >>> 12 & 63] | SP_TABLE[128 | xorHigh24 >>> 6 & 63] | SP_TABLE[192 | xorHigh24 & 63] | SP_TABLE[256 | xorLow24 >>> 18 & 63] | SP_TABLE[320 | xorLow24 >>> 12 & 63] | SP_TABLE[384 | xorLow24 >>> 6 & 63] | SP_TABLE[448 | xorLow24 & 63];
}
/**
* DES 加密/解密单个64位数据块。
*
* @param input 8字节的输入数据块 (明文或密文)。
* @param output 8字节的可变切片，用于存储输出数据块 (密文或明文)。
* @param keySchedule 一个包含16个轮密钥的向量的引用，每个轮密钥是6字节。
*/
function desCrypt(input, output, keySchedule) {
	let left = 0;
	let right = 0;
	for (let i = 0; i < 8; i++) {
		const idx = i << 8 | input[i];
		left |= IP_LEFT_TABLE[idx];
		right |= IP_RIGHT_TABLE[idx];
	}
	for (let i = 0; i < 15; i++) {
		const temp = right;
		right = (left ^ fFunction(right, keySchedule[i * 2], keySchedule[i * 2 + 1])) >>> 0;
		left = temp;
	}
	left = (left ^ fFunction(right, keySchedule[30], keySchedule[31])) >>> 0;
	let outLeft = 0;
	let outRight = 0;
	for (let i = 0; i < 4; i++) {
		const idxL = i << 8 | left >>> 24 - i * 8 & 255;
		outLeft |= INV_IP_LEFT_TABLE[idxL];
		outRight |= INV_IP_RIGHT_TABLE[idxL];
		const idxR = i + 4 << 8 | right >>> 24 - i * 8 & 255;
		outLeft |= INV_IP_LEFT_TABLE[idxR];
		outRight |= INV_IP_RIGHT_TABLE[idxR];
	}
	output[0] = outLeft >>> 24 & 255;
	output[1] = outLeft >>> 16 & 255;
	output[2] = outLeft >>> 8 & 255;
	output[3] = outLeft & 255;
	output[4] = outRight >>> 24 & 255;
	output[5] = outRight >>> 16 & 255;
	output[6] = outRight >>> 8 & 255;
	output[7] = outRight & 255;
}
/**
* 非标准 3DES 编解码器
*/
var QqMusicCodec = class {
	encryptSchedule;
	decryptSchedule;
	constructor() {
		this.decryptSchedule = [
			keySchedule(KEY_3, 1),
			keySchedule(KEY_2, 0),
			keySchedule(KEY_1, 1)
		];
		this.encryptSchedule = [
			keySchedule(KEY_1, 0),
			keySchedule(KEY_2, 1),
			keySchedule(KEY_3, 0)
		];
	}
	/**
	* 解密一个8字节的数据块。
	*/
	decryptBlock(input, output) {
		const temp1 = /* @__PURE__ */ new Uint8Array(8);
		const temp2 = /* @__PURE__ */ new Uint8Array(8);
		desCrypt(input, temp1, this.decryptSchedule[0]);
		desCrypt(temp1, temp2, this.decryptSchedule[1]);
		desCrypt(temp2, output, this.decryptSchedule[2]);
	}
	/**
	* 加密一个8字节的数据块。
	*/
	encryptBlock(input, output) {
		const temp1 = /* @__PURE__ */ new Uint8Array(8);
		const temp2 = /* @__PURE__ */ new Uint8Array(8);
		desCrypt(input, temp1, this.encryptSchedule[0]);
		desCrypt(temp1, temp2, this.encryptSchedule[1]);
		desCrypt(temp2, output, this.encryptSchedule[2]);
	}
};
new QqMusicCodec();
/**
* 将一组音节拼接为完整文本
* @param words 音节数组
* @returns 拼接后的文本
*/
function joinWords(words) {
	return words.map((word) => word.word).join("");
}
/**
* 判断一组音节是否为逐字歌词
*
* 逐行歌词只有一个音节，且该音节与歌词同时开始，
* 因此可以直接由音节推导出来，无需额外的标记
* @param words 音节数组
* @param startTime 歌词行的开始时间
* @returns 是否为逐字歌词
*/
function isWordSyncLyric(words, startTime) {
	if (words.length === 0) return false;
	if (words.length > 1) return true;
	return words[0].startTime !== startTime;
}
const BG_PAREN_BEGIN = /^[(（]/;
const BG_PAREN_END = /[）)]$/;
/**
* 判断一段歌词文本是否为背景人声
*
* 只有整段文本都被圆括号包裹时才算数，半角与全角括号都接受。
* 括号内没有内容的不算，避免把 `()` 这样的写法当作背景人声
* @param text 一段歌词文本
* @returns 是否为背景人声
*/
function isBackgroundVocalText(text) {
	return text.length > 2 && BG_PAREN_BEGIN.test(text) && BG_PAREN_END.test(text);
}
/**
* 去掉背景人声最外层的圆括号
* @param words 音节数组，会被就地修改
*/
function trimBackgroundVocalParentheses(words) {
	if (words.length === 0) return;
	words[0].word = words[0].word.slice(1);
	const lastWord = words[words.length - 1];
	lastWord.word = lastWord.word.slice(0, -1);
}
//#endregion
//#region src/formats/lrc/metadata.ts
const LRC_METADATA_REGEX = /^\[\s*(?<key>[a-zA-Z]+)\s*:\s*(?<value>.*?)\s*\]$/;
/**
* 解析一行 LRC 元数据，如 `[ti:标题]`
* @param line 已去除首尾空白的单行文本
* @returns 元数据键值对，若不是元数据行则为 `null`
*/
function parseLrcMetadataLine(line) {
	const match = line.match(LRC_METADATA_REGEX);
	if (!match?.groups) return null;
	const key = match.groups.key.toLowerCase();
	const value = match.groups.value.trim();
	if (!value) return null;
	return [[key, [value]]];
}
/**
* 将元数据合并进目标元数据表
*
* 同名键的取值会按顺序合并并去重
* @param target 目标元数据表，会被就地修改
* @param source 待合并的元数据表
*/
function mergeMetadata(target, source) {
	for (const [key, values] of source) {
		const existing = target.find(([targetKey]) => targetKey === key);
		if (!existing) {
			target.push([key, [...values]]);
			continue;
		}
		for (const value of values) if (!existing[1].includes(value)) existing[1].push(value);
	}
}
//#endregion
//#region src/formats/lrc/types.ts
/**
* 各歌词模式的行为，由解析器与生成器共用
*/
const LRC_MODE_FEATURES = {
	plain: {
		wordLevel: false,
		inlineAuxiliary: true
	},
	enhanced: {
		wordLevel: true,
		inlineAuxiliary: false
	},
	spl: {
		wordLevel: true,
		inlineAuxiliary: false
	}
};
//#endregion
//#region src/formats/lrc/parser.ts
/**
* 注释行的行首标记
*
* `#` 是 LRC 生态中常见的注释写法，`//` 则是 SPL 标准在示例里标注说明的写法，
* 两者都没有被写进格式规范，这里一并按整行丢弃处理
*/
const COMMENT_PREFIXES = ["#", "//"];
var LrcParser = class LrcParser {
	mode;
	/**
	* 匹配行内所有的逐字时间戳
	*
	* 例如 `<05:21.22>` 或 `[05:23.22]`，`[00:13]` 这样省略毫秒段的写法同样算数，省略时视作 `0`。
	* 秒与毫秒之间本应使用半角句号，这里也接受半角冒号，以兼容不规范的既有歌词文件
	*/
	static WORD_TIMESTAMP_REGEX = /(?:\[|<)(?<min>\d{1,3}):(?<sec>\d{1,2})(?:[:.](?<ms>\d{1,6}))?(?:\]|>)/g;
	constructor(options) {
		this.mode = options?.mode ?? "spl";
	}
	/**
	* 解析 LRC 家族歌词
	* @param text 歌词文本
	* @returns 解析结果
	*/
	parse(text) {
		const metadata = [];
		const allParsedLines = [];
		const state = {
			lastMainLines: [],
			mainLinesByStartTime: /* @__PURE__ */ new Map(),
			translations: /* @__PURE__ */ new Map()
		};
		for (const rawLine of text.split(/\r?\n/)) {
			const trimmedLine = rawLine.trim();
			if (!trimmedLine) continue;
			if (COMMENT_PREFIXES.some((prefix) => trimmedLine.startsWith(prefix))) continue;
			const parsedMeta = parseLrcMetadataLine(trimmedLine);
			if (parsedMeta) {
				mergeMetadata(metadata, parsedMeta);
				continue;
			}
			const tokens = this.tokenizeLine(trimmedLine);
			if (tokens.every((t) => t.type === "text")) {
				this.appendTranslation(trimmedLine, [], state);
				continue;
			}
			const features = this.getLineFeatures(tokens);
			if (features.text.trim() === "") {
				this.appendExplicitEndTime(tokens, state.lastMainLines);
				continue;
			}
			const newLines = features.isWordSync ? this.parseWordSyncLine(tokens, features, state) : this.parsePlainLines(tokens, features, state);
			if (newLines.length > 0) {
				this.applyBackgroundVocal(newLines, features.isBG);
				allParsedLines.push(...newLines);
				state.lastMainLines = newLines;
				for (const line of newLines) if (!state.mainLinesByStartTime.has(line.startTime)) state.mainLinesByStartTime.set(line.startTime, line);
			}
		}
		return {
			metadata,
			lines: this.expandTranslations(this.finalizeLyricLines(allParsedLines), state.translations)
		};
	}
	/**
	* 语法分析器
	*/
	tokenizeLine(line) {
		const tokens = [];
		let lastIndex = 0;
		for (const match of line.matchAll(LrcParser.WORD_TIMESTAMP_REGEX)) {
			if (!match.groups) continue;
			const matchIndex = match.index ?? 0;
			const textBefore = line.substring(lastIndex, matchIndex);
			if (textBefore) tokens.push({
				type: "text",
				val: textBefore
			});
			const time = parseTimestampParts(match.groups.min, match.groups.sec, match.groups.ms);
			tokens.push({
				type: "time",
				val: time
			});
			lastIndex = matchIndex + match[0].length;
		}
		const textAfter = line.substring(lastIndex);
		if (textAfter) tokens.push({
			type: "text",
			val: textAfter
		});
		return tokens;
	}
	getLineFeatures(tokens) {
		const firstTextIndex = tokens.findIndex((t) => t.type === "text");
		let isWordSync = false;
		if (firstTextIndex > 0) {
			for (let i = firstTextIndex + 1; i < tokens.length; i++) if (tokens[i].type === "time") {
				isWordSync = true;
				break;
			}
		}
		const text = tokens.filter((t) => t.type === "text").map((t) => t.val).join("");
		return {
			firstTextIndex,
			isWordSync,
			isBG: isBackgroundVocalText(text),
			text
		};
	}
	/**
	* 把整行被圆括号包裹的歌词行标记为背景人声，并去掉最外层的括号
	*
	* 与 YRC、QRC 的做法一致，只按整行是否被括号包裹判断。
	* 多个背景人声行各自独立处理，不做归并或配对
	* @param lines 已解析出来的歌词行
	* @param isBG 该行是否为背景人声行
	*/
	applyBackgroundVocal(lines, isBG) {
		if (!isBG) return;
		for (const line of lines) {
			line.isBG = true;
			trimBackgroundVocalParentheses(line.words);
		}
	}
	/**
	* 尝试将一段文本记录为已出现过的某（组）歌词行的翻译
	*
	* 时间信息必须一致才会认为是翻译，否则视为独立的歌词行
	* @returns 是否成功记录为翻译
	*/
	appendTranslation(text, baseTimes, state) {
		if (text.trim() === "") return false;
		const targets = baseTimes.length === 0 ? state.lastMainLines : this.matchLinesByTime(baseTimes, state.mainLinesByStartTime);
		if (!targets || targets.length === 0) return false;
		for (const line of targets) {
			const texts = state.translations.get(line);
			if (texts) texts.push(text);
			else state.translations.set(line, [text]);
		}
		return true;
	}
	/**
	* 按时间戳找出与之对应的歌词行
	*
	* 翻译行可以不紧挨着主歌词行，所以在全部已出现的主歌词行里按开始时间查找。
	* 重复行写法的翻译需要每个时间戳都能找到宿主，只要有一个落空就不算翻译
	* @returns 对应的歌词行，时间信息不一致时为 `null`
	*/
	matchLinesByTime(baseTimes, mainLinesByStartTime) {
		const targets = [];
		for (const baseTime of baseTimes) {
			const line = mainLinesByStartTime.get(baseTime);
			if (!line) return null;
			targets.push(line);
		}
		return targets;
	}
	/**
	* 将一行只有时间戳的歌词行作为上一（组）歌词行的显式结束时间
	*
	* 与行内写法 `文本[结束时间]` 一致，取该行最后一个时间戳作为结束时间。
	* 上一（组）歌词行不存在、已经有结束时间，或该时间戳不晚于其开始时间时，整行被忽略
	*
	* 重复行写法（`[t1][t2]文本`）会产生多条内容相同的歌词行，
	* 此时这个结束时间应该归属哪一条存在语义模糊：
	* 给最早的一条会让组内各行的结束时间不一致，给所有行又会造成时间区间相互重叠，
	* 格式本身没有说明哪种解读正确。这里选择只标记最后一条（即时间上最近一次出现）的行，
	* 组内其余行仍交给后续的推导逻辑决定结束时间
	*/
	appendExplicitEndTime(tokens, lastMainLines) {
		const lastTimeToken = tokens.findLast((token) => token.type === "time");
		const lastLine = lastMainLines[lastMainLines.length - 1];
		if (!lastTimeToken || !lastLine) return;
		const endTime = lastTimeToken.val;
		if (lastLine.endTime !== -1 || endTime <= lastLine.startTime) return;
		lastLine.endTime = endTime;
	}
	parsePlainLines(tokens, features, state) {
		const baseTimes = [];
		const endIndex = features.firstTextIndex !== -1 ? features.firstTextIndex : tokens.length;
		for (let i = 0; i < endIndex; i++) {
			const token = tokens[i];
			if (token.type === "time" && !baseTimes.includes(token.val)) baseTimes.push(token.val);
		}
		if (!features.isBG && this.appendTranslation(features.text, baseTimes, state)) return [];
		return baseTimes.map((baseTime) => createLine({
			startTime: baseTime,
			endTime: -1,
			words: [createWord({
				word: features.text,
				startTime: baseTime,
				endTime: -1
			})]
		}));
	}
	parseWordSyncLine(tokens, features, state) {
		const firstToken = tokens[0];
		const delayToken = tokens[features.firstTextIndex - 1];
		if (firstToken?.type !== "time" || delayToken?.type !== "time") return [];
		const baseTime = firstToken.val;
		if (!features.isBG && this.appendTranslation(features.text, [baseTime], state)) return [];
		const syllableStartTimeInitial = delayToken.val;
		let explicitEnd;
		const syllables = [];
		let currentText = "";
		let syllableStartTime = syllableStartTimeInitial;
		const pushSyllable = (text, start, end) => {
			syllables.push(createWord({
				word: text,
				startTime: start,
				endTime: end
			}));
		};
		for (let i = features.firstTextIndex; i < tokens.length; i++) {
			const tok = tokens[i];
			if (tok.type === "text") currentText += tok.val;
			else if (tok.type === "time") {
				const nextTime = tok.val;
				if (currentText !== "") {
					pushSyllable(currentText, syllableStartTime, nextTime);
					currentText = "";
				}
				syllableStartTime = nextTime;
				if (i === tokens.length - 1) explicitEnd = nextTime;
			}
		}
		if (currentText !== "") pushSyllable(currentText, syllableStartTime, -1);
		return [createLine({
			startTime: baseTime,
			endTime: explicitEnd ?? -1,
			words: isWordSyncLyric(syllables, baseTime) ? syllables : [createWord({
				word: features.text,
				startTime: baseTime,
				endTime: -1
			})]
		})];
	}
	finalizeLyricLines(allParsedLines) {
		allParsedLines.sort((a, b) => a.startTime - b.startTime);
		this.resolveEndTimes(allParsedLines);
		if (!LRC_MODE_FEATURES[this.mode].wordLevel) this.stripWordTimings(allParsedLines);
		return allParsedLines;
	}
	/**
	* 决定所有尚未推导的时间，逐行歌词取下一行的开始时间，逐字歌词还会收尾最后一个音节
	*/
	resolveEndTimes(allParsedLines) {
		for (let i = 0; i < allParsedLines.length; i++) {
			const line = allParsedLines[i];
			const isLastLine = i === allParsedLines.length - 1;
			if (line.endTime === -1) {
				if (isLastLine && !isWordSyncLyric(line.words, line.startTime)) line.endTime = MAX_LRC_TIMESTAMP;
				else if (!isLastLine) line.endTime = allParsedLines[i + 1].startTime;
			}
			const words = line.words;
			if (words.length > 0) for (let j = 0; j < words.length; j++) {
				const word = words[j];
				if (word.endTime !== -1) continue;
				if (j + 1 < words.length) word.endTime = words[j + 1].startTime;
				else if (isLastLine && line.endTime === -1) {
					word.endTime = word.startTime + 1e3;
					line.endTime = word.endTime;
				} else word.endTime = line.endTime;
			}
		}
	}
	/**
	* 普通 LRC 模式丢弃逐字时间戳，只留下覆盖整行的单个音节
	*/
	stripWordTimings(allParsedLines) {
		for (const line of allParsedLines) {
			if (line.words.length <= 1) continue;
			line.words = [createWord({
				word: joinWords(line.words),
				startTime: line.startTime,
				endTime: line.endTime
			})];
		}
	}
	/**
	* 将翻译展开成与主歌词行同时开始、同时结束的独立歌词行
	*/
	expandTranslations(lines, translations) {
		if (translations.size === 0) return lines;
		const result = [];
		for (const line of lines) {
			result.push(line);
			for (const text of translations.get(line) ?? []) result.push(createLine({
				startTime: line.startTime,
				endTime: line.endTime,
				words: [createWord({
					word: text,
					startTime: line.startTime,
					endTime: line.endTime
				})]
			}));
		}
		return result;
	}
};
//#endregion
//#region src/formats/lrc/index.ts
/**
* 解析任意 LRC 家族歌词，包括普通 LRC、增强型 LRC、ESLyric 逐词歌词与 Salt Player Lyrics
*
* 因为 Salt Player Lyrics 是其余格式的超集，所以一个接口即可解析全部种类
*
* 同一时间可能出现多条歌词行（例如翻译与音译），
* 本接口不做多语言适配，由使用者自行决定如何使用这些时间相同的歌词行
*
* @param text 歌词文本
* @param options 解析选项
* @returns 解析出来的歌词与元数据
*/
function parseLrcLike(text, options) {
	return new LrcParser(options).parse(text);
}
/**
* 解析 LyRiC 格式的歌词字符串
* @param lrc 歌词字符串
* @returns 成功解析出来的歌词
*/
function parseLrc(lrc) {
	return parseLrcLike(lrc).lines;
}

/**
 * 长标题自动横向滚动：只在文字超出父容器时启动，未超出时保持静止。
 * 用法：<span v-marquee>标题</span>，父元素需要 overflow:hidden。
 */
function refresh(el) {
  const text = el.textContent || '';
  if (el.dataset.mpMarqueeText === text) return
  el.dataset.mpMarqueeText = text;
  el.classList.remove('mp-marquee-run');
  el.style.removeProperty('--mp-marquee-distance');
  el.style.removeProperty('--mp-marquee-duration');
  const parent = el.parentElement;
  if (!parent) return
  requestAnimationFrame(() => {
    const distance = el.offsetWidth - parent.clientWidth;
    if (distance <= 4) return
    el.style.setProperty('--mp-marquee-distance', `-${distance}px`);
    el.style.setProperty('--mp-marquee-duration', `${Math.min(32, Math.max(8, distance / 18 + 4))}s`);
    el.classList.add('mp-marquee-run');
  });
}

const vMarquee = {
  mounted: refresh,
  updated: refresh,
};

/**
 * 跨组件的小状态：迷你条 / 悬浮歌词 → 打开插件播放页，
 * 以及迷你条与悬浮歌词互相控制显示。
 */
const {ref: ref$5} = await importShared('vue');


let openNowPlayingRequested = false;
let npOpener = null;
let miniBarToggler = null;

/** 迷你条当前是否显示（悬浮歌词里的按钮据此切换）。 */
const miniBarVisible = ref$5(false);

/** 请求打开播放页：插件页在线时直接打开（返回 true），否则留给下次挂载消费。 */
function requestNowPlaying() {
  if (npOpener) {
    npOpener();
    return true
  }
  openNowPlayingRequested = true;
  return false
}

/** 插件页挂载后取走待处理的请求。 */
function consumeNowPlayingRequest() {
  const value = openNowPlayingRequested;
  openNowPlayingRequested = false;
  return value
}

/** 插件页注册「打开播放页」的实现，组件卸载时传 null 注销。 */
function registerNpOpener(opener) {
  npOpener = typeof opener === 'function' ? opener : null;
}

/** 迷你条宿主注册「显示/隐藏迷你条」的实现。 */
function registerMiniBarToggler(toggler) {
  miniBarToggler = typeof toggler === 'function' ? toggler : null;
}

/** 悬浮歌词里点按钮：有迷你条就关掉，没有就显示。 */
function toggleMiniBar() {
  miniBarToggler?.();
}

const {unref:_unref$2,createElementVNode:_createElementVNode$2,openBlock:_openBlock$2,createElementBlock:_createElementBlock$2,createCommentVNode:_createCommentVNode$2,withModifiers:_withModifiers$2,normalizeClass:_normalizeClass$2,toDisplayString:_toDisplayString$2,vShow:_vShow$1,withDirectives:_withDirectives$1,vModelText:_vModelText$1,createTextVNode:_createTextVNode$1,vModelCheckbox:_vModelCheckbox$1,normalizeStyle:_normalizeStyle$2} = await importShared('vue');


const _hoisted_1$2 = { class: "mp-fl-tools" };
const _hoisted_2$2 = ["title"];
const _hoisted_3$2 = {
  key: 0,
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_4$2 = {
  key: 1,
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_5$2 = ["title"];
const _hoisted_6$2 = { class: "mp-fl-volwrap" };
const _hoisted_7$2 = ["title"];
const _hoisted_8$2 = {
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_9$2 = {
  key: 0,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z"
};
const _hoisted_10$2 = {
  key: 1,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z"
};
const _hoisted_11$2 = {
  key: 2,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 3.2v2.1a6.9 6.9 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"
};
const _hoisted_12$2 = ["title"];
const _hoisted_13$2 = {
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_14$2 = {
  key: 0,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z"
};
const _hoisted_15$2 = {
  key: 1,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z"
};
const _hoisted_16$2 = ["value"];
const _hoisted_17$2 = ["title"];
const _hoisted_18$2 = {
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_19$2 = {
  key: 0,
  d: "M12 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm6-7h-1V7a5 5 0 0 0-10 0v3H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM9 7a3 3 0 0 1 6 0v3H9V7z"
};
const _hoisted_20$2 = {
  key: 1,
  d: "M12 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm6-7H9V7a3 3 0 0 1 6 0h2a5 5 0 0 0-10 0v3H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z"
};
const _hoisted_21$2 = { class: "mp-fl-range" };
const _hoisted_22$2 = { class: "mp-fl-range" };
const _hoisted_23$2 = { class: "mp-fl-range" };
const _hoisted_24$2 = { class: "mp-fl-check" };
const _hoisted_25$2 = { class: "mp-fl-track" };

const {computed: computed$2,nextTick: nextTick$2,onBeforeUnmount: onBeforeUnmount$2,onMounted: onMounted$2,ref: ref$4,watch: watch$2} = await importShared('vue');

const STYLE_KEY = 'mp_float_lyrics_style';
const LOCK_KEY = 'mp_float_lyrics_locked';
const OFFSET_KEY = 'mp_float_lyrics_offset';

const _sfc_main$2 = {
  __name: 'FloatingLyrics',
  props: {
  api: { type: Object, default: null },
  pluginId: { type: String, default: 'MusicPlayer' },
},
  setup(__props) {

/**
 * 全局悬浮歌词：固定在页面右上/上层，跟随播放显示当前歌词与翻译。
 * 支持拖动、锁定、调色、调字号；原文自动折行（最多两排），进度用底部细线表示。
 */
const props = __props;

const DEFAULT_STYLE = { color: '#ffffff', transColor: '#b9b4c7', size: 18, transSize: 13, showTrans: true, width: 520 };

const lines = ref$4([]);
const style = ref$4(loadStyle());
const locked = ref$4(loadLocked());
const toolsOpen = ref$4(false);
const hovering = ref$4(false);
const colorOpen = ref$4(false);
// 触屏设备没有真正的鼠标悬停：手机的「粘住的 hover」会让工具条永远显示
const hasHover = typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
// 电脑端完全由鼠标进出控制（调色面板打开时保持），避免点击后 toolsOpen 残留；
// 触屏端只认点击开关
const controlsVisible = computed$2(() => (hasHover ? hovering.value || colorOpen.value : toolsOpen.value));
const offset = ref$4(loadOffset());
const dragging = ref$4(false);
const rootRef = ref$4(null);
let dragState = null;
let suppressClick = false;
let hoverTimer = null;
let tickTimer = null;
let baseProgress = progress.value;
let baseAt = performance.now();

/* ------------------------------------------------------------------ 时间轴 */
const nowSec = ref$4(progress.value);
watch$2(progress, (value) => {
  baseProgress = value;
  baseAt = performance.now();
});
watch$2(playing, () => {
  baseProgress = progress.value;
  baseAt = performance.now();
});

const currentIndex = computed$2(() => {
  const list = lines.value;
  const nowMs = nowSec.value * 1000;
  let index = -1;
  for (let i = 0; i < list.length; i++) {
    if (list[i].startTime <= nowMs) index = i;
    else break
  }
  return index
});
const line = computed$2(() => lines.value[currentIndex.value] || null);

/* ------------------------------------------------------------------ 样式 */
const rootStyle = computed$2(() => ({
  transform: `translate(calc(-50% + ${offset.value.dx}px), ${offset.value.dy}px)`,
  // 宽度可调（左右）；92vw 上限保证手机上不会超出屏幕
  width: `min(${style.value.width || 520}px, 92vw)`,
}));
const lineBoxStyle = computed$2(() => ({ fontSize: `${style.value.size}px`, color: style.value.color }));
const transBoxStyle = computed$2(() => ({ fontSize: `${style.value.transSize}px`, color: style.value.transColor }));

/* ------------------------------------------------------------------ 数据 */
function wordsText(item) {
  return (item.words || []).map((word) => word.word).join('').trim()
}

/** 把原文/翻译 LRC 合并成按时间排序的行。 */
function buildLines(text, translated) {
  const origin = text ? parseLrc(text) : [];
  if (!origin.length) return []
  const transMap = (translated ? parseLrc(translated) : [])
    .map((item) => ({ time: item.startTime, text: wordsText(item) }))
    .filter((item) => item.text);
  return origin
    .map((item) => ({
      startTime: item.startTime || 0,
      text: wordsText(item),
      trans: transMap.find((entry) => Math.abs(entry.time - (item.startTime || 0)) <= 1200)?.text || '',
    }))
    .filter((item) => item.text)
}

async function loadLyrics() {
  const track = current.value;
  if (!track) {
    lines.value = [];
    return
  }
  // 先用缓存里的歌词铺上，避免迷你化/重新挂载时先空白一下
  const cached = cachedLyrics(track.id);
  if (cached) lines.value = buildLines(cached.lyrics, cached.translated);
  const data = await fetchLyrics(props.api, track.id);
  if (!data) return
  if (!data.lyrics && cached) return
  lines.value = buildLines(data.lyrics, data.translated);
}

/* ------------------------------------------------------------------ 拖动 / 工具条 */
function loadStyle() {
  try {
    const raw = JSON.parse(localStorage.getItem(STYLE_KEY) || 'null');
    if (raw && typeof raw === 'object') return { ...DEFAULT_STYLE, ...raw }
  } catch {
    /* 忽略 */
  }
  return { ...DEFAULT_STYLE }
}

function saveStyle() {
  try {
    localStorage.setItem(STYLE_KEY, JSON.stringify(style.value));
  } catch {
    /* 忽略 */
  }
  // 同步回插件设置，保证设置页与悬浮歌词颜色一致
  if (props.api) {
    client
      .post(props.api, '/config', {
        lyrics_color: style.value.color,
        lyrics_translation_color: style.value.transColor,
      })
      .catch(() => {});
  }
}

/** 跟随设置页保存的歌词颜色（首次打开/重新打开悬浮歌词时生效）。 */
async function syncColorsFromConfig() {
  if (!props.api) return
  try {
    const config = await client.get(props.api, '/config');
    if (config?.lyrics_color) style.value.color = config.lyrics_color;
    if (config?.lyrics_translation_color) style.value.transColor = config.lyrics_translation_color;
  } catch {
    /* 配置读取失败时保持本地样式 */
  }
}

function loadLocked() {
  try {
    return localStorage.getItem(LOCK_KEY) === '1'
  } catch {
    return false
  }
}

function loadOffset() {
  try {
    const raw = JSON.parse(localStorage.getItem(OFFSET_KEY) || 'null');
    if (raw && Number.isFinite(raw.dx) && Number.isFinite(raw.dy)) return { dx: raw.dx, dy: raw.dy }
  } catch {
    /* 忽略 */
  }
  return { dx: 0, dy: 0 }
}

function saveOffset() {
  try {
    localStorage.setItem(OFFSET_KEY, JSON.stringify(offset.value));
  } catch {
    /* 忽略 */
  }
}

/** 把歌词窗限制在可视区内（用 visualViewport 兼容手机地址栏/底部工具栏）。 */
function clampToViewport() {
  if (!rootRef.value) return
  const rect = rootRef.value.getBoundingClientRect();
  const vv = window.visualViewport;
  const vLeft = vv ? vv.offsetLeft : 0;
  const vTop = vv ? vv.offsetTop : 0;
  const vRight = vv ? vv.offsetLeft + vv.width : window.innerWidth;
  const vBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
  let { dx, dy } = offset.value;
  let changed = false;
  // 窗口比可视区窄时才做左右限制，否则无法移动
  if (rect.width <= vRight - vLeft - 16) {
    if (rect.left < vLeft + 8) {
      dx += vLeft + 8 - rect.left;
      changed = true;
    } else if (rect.right > vRight - 8) {
      dx -= rect.right - (vRight - 8);
      changed = true;
    }
  }
  if (rect.top < vTop + 8) {
    dy += vTop + 8 - rect.top;
    changed = true;
  } else if (rect.bottom > vBottom - 8) {
    dy -= rect.bottom - (vBottom - 8);
    changed = true;
  }
  if (changed) offset.value = { dx, dy };
}

function revealTools() {
  toolsOpen.value = true;
}

function onRootClick(event) {
  // 拖动结束后的那次 click 不再切换工具条
  if (suppressClick) {
    suppressClick = false;
    return
  }
  // 点窗口里除按钮/输入框/设置面板以外的任何地方都算「点窗口」：歌词、译文、空白、拖动手柄都行
  if (event.target.closest('button, input, .mp-fl-color')) return
  // 电脑端由鼠标进出决定显示，点击不再锁定状态（否则移开鼠标也收不回去）
  if (hasHover) return
  toolsOpen.value = !toolsOpen.value;
  if (!toolsOpen.value) colorOpen.value = false;
}

/** 电脑端：移入显示，移出延迟 250ms 收起，方便鼠标移到上方的控制条。 */
function onHoverEnter() {
  if (!hasHover) return
  clearTimeout(hoverTimer);
  hovering.value = true;
}

function onHoverLeave() {
  if (!hasHover) return
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => {
    hovering.value = false;
    colorOpen.value = false;
    toolsOpen.value = false;
  }, 250);
}

/** 进入插件播放页：插件页在线就直接打开播放层，否则导航过去。 */
function openPlayerPage() {
  if (requestNowPlaying()) return
  location.hash = `#/plugin-app/${props.pluginId}/main`;
}

function toggleLock() {
  locked.value = !locked.value;
  try {
    localStorage.setItem(LOCK_KEY, locked.value ? '1' : '0');
  } catch {
    /* 忽略 */
  }
  if (locked.value) {
    toolsOpen.value = false;
    colorOpen.value = false;
  }
}

/** 开始一次拖动（PC 整窗、触屏顶部手柄共用）。 */
function beginDrag(event) {
  dragState = {
    sx: event.clientX,
    sy: event.clientY,
    dx: offset.value.dx,
    dy: offset.value.dy,
    moved: false,
  };
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
}

/** 触屏：只有顶部手柄能拖动，歌词文字区域留给页面滚动。 */
function onGripDown(event) {
  if (locked.value || event.button > 0) return
  event.preventDefault();
  event.stopPropagation();
  event.currentTarget.setPointerCapture?.(event.pointerId);
  beginDrag(event);
}

/** 电脑：窗口任意空白处都能拖动。 */
function onPointerDown(event) {
  if (!hasHover) return
  if (event.button !== 0 || locked.value) return
  if (event.target.closest('button, input, .mp-fl-color, .mp-fl-grip')) return
  beginDrag(event);
}

function onPointerMove(event) {
  if (!dragState) return
  const moveX = event.clientX - dragState.sx;
  const moveY = event.clientY - dragState.sy;
  if (!dragState.moved && Math.hypot(moveX, moveY) < 2) return
  dragState.moved = true;
  dragging.value = true;
  offset.value = { dx: dragState.dx + moveX, dy: dragState.dy + moveY };
  clampToViewport();
  event.preventDefault();
}

function onPointerUp() {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
  if (dragState?.moved) {
    clampToViewport();
    saveOffset();
    suppressClick = true;
    setTimeout(() => (suppressClick = false), 0);
  }
  dragging.value = false;
  dragState = null;
}

/* ------------------------------------------------------------------ 投送 */
const castOutput = ref$4('web');
let castTimer = null;

async function loadCastState() {
  try {
    const data = await client.get(props.api, '/cast/state');
    const session = data.session || {};
    castOutput.value = session.output === 'device' ? 'device' : 'web';
    if (castOutput.value === 'device') {
      progress.value = Number(session.position_sec) || 0;
      duration.value = Number(session.duration_sec) || duration.value;
      playing.value = session.transport_state === 'PLAYING';
    }
  } catch {
    castOutput.value = 'web';
  }
}

async function postCast(action, value) {
  try {
    await client.post(props.api, '/cast/control', value === undefined ? { action } : { action, value });
  } catch {
    /* 忽略 */
  }
}

function playToggle() {
  if (castOutput.value === 'device') {
    postCast(playing.value ? 'pause' : 'play');
    playing.value = !playing.value;
    return
  }
  toggle();
}

function playPrev() {
  if (castOutput.value === 'device') postCast('prev');
  else prev();
}

function playNext() {
  if (castOutput.value === 'device') postCast('next');
  else next();
}

const volOpen = ref$4(false);
const isMuted = computed$2(() => volume.value <= 0.001);
let preMuteVolume = 0.5;

function setVolume(value) {
  const clamped = Math.min(1, Math.max(0, value));
  if (castOutput.value === 'device') postCast('volume', Math.round(clamped * 100));
  else volume.value = clamped;
}

function onVolumeInput(event) {
  setVolume(Number(event.target.value) / 100);
}

function nudgeVolume(delta) {
  setVolume(volume.value + delta);
}

/** 弹窗里的静音按钮：静音前记住音量。 */
function toggleMute() {
  if (volume.value > 0.001) {
    preMuteVolume = volume.value;
    setVolume(0);
  } else {
    setVolume(preMuteVolume > 0 ? preMuteVolume : 0.5);
  }
}

/** 电脑端：在弹出来的音量窗口里滚动滚轮调音量。 */
function onVolumeWheel(event) {
  nudgeVolume(event.deltaY < 0 ? 0.05 : -0.05);
}

function onDocPointerDown(event) {
  if (!rootRef.value?.contains(event.target)) {
    // 只关音量/调色这类浮层；操作条只由点击歌词窗口本身控制
    volOpen.value = false;
    colorOpen.value = false;
  }
}

/* ------------------------------------------------------------------ 生命周期 */
onMounted$2(() => {
  document.addEventListener('pointerdown', onDocPointerDown);
  window.addEventListener('resize', clampToViewport);
  window.visualViewport?.addEventListener('resize', clampToViewport);
  nextTick$2(clampToViewport);
  syncColorsFromConfig();
  loadCastState();
  castTimer = setInterval(() => {
    if (castOutput.value === 'device') loadCastState();
  }, 4000);
  tickTimer = setInterval(() => {
    nowSec.value = baseProgress + (playing.value ? (performance.now() - baseAt) / 1000 : 0);
  }, 100);
  if (!current.value) hideFloatingLyrics();
});

onBeforeUnmount$2(() => {
  document.removeEventListener('pointerdown', onDocPointerDown);
  window.removeEventListener('resize', clampToViewport);
  window.visualViewport?.removeEventListener('resize', clampToViewport);
  clearInterval(tickTimer);
  clearInterval(castTimer);
  clearTimeout(hoverTimer);
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
});

// 改宽度后重新收进可视区
watch$2(
  () => style.value.width,
  () => nextTick$2(clampToViewport),
);

watch$2(
  () => current.value?.id,
  (id) => {
    if (!id) {
      lines.value = [];
      return
    }
    loadLyrics();
  },
  { immediate: true },
);

watch$2(current, (value) => {
  // 清空/停止后不再显示悬浮歌词
  if (!value) hideFloatingLyrics();
});

return (_ctx, _cache) => {
  return (_openBlock$2(), _createElementBlock$2("div", {
    ref_key: "rootRef",
    ref: rootRef,
    class: _normalizeClass$2(["mp-fl", { locked: locked.value, dragging: dragging.value, active: controlsVisible.value }]),
    style: _normalizeStyle$2(rootStyle.value),
    onClick: onRootClick,
    onPointerdown: onPointerDown,
    onMouseenter: onHoverEnter,
    onMouseleave: onHoverLeave
  }, [
    (!_unref$2(hasHover))
      ? (_openBlock$2(), _createElementBlock$2("div", {
          key: 0,
          class: "mp-fl-grip",
          title: "按住拖动",
          onPointerdown: onGripDown
        }, [...(_cache[19] || (_cache[19] = [
          _createElementVNode$2("i", null, null, -1),
          _createElementVNode$2("i", null, null, -1)
        ]))], 32))
      : _createCommentVNode$2("", true),
    _withDirectives$1(_createElementVNode$2("div", _hoisted_1$2, [
      _createElementVNode$2("button", {
        title: "上一首",
        onClick: _cache[0] || (_cache[0] = _withModifiers$2($event => (playPrev()), ["stop"]))
      }, [...(_cache[20] || (_cache[20] = [
        _createElementVNode$2("svg", {
          viewBox: "0 0 24 24",
          "aria-hidden": "true"
        }, [
          _createElementVNode$2("path", { d: "M6 5h2v14H6zM19 5.5v13L9 12z" })
        ], -1)
      ]))]),
      _createElementVNode$2("button", {
        class: "mp-fl-play",
        title: _unref$2(playing) ? '暂停' : '播放',
        onClick: _cache[1] || (_cache[1] = _withModifiers$2($event => (playToggle()), ["stop"]))
      }, [
        (_unref$2(playing))
          ? (_openBlock$2(), _createElementBlock$2("svg", _hoisted_3$2, [...(_cache[21] || (_cache[21] = [
              _createElementVNode$2("path", { d: "M7 5h4v14H7zM13 5h4v14h-4z" }, null, -1)
            ]))]))
          : (_openBlock$2(), _createElementBlock$2("svg", _hoisted_4$2, [...(_cache[22] || (_cache[22] = [
              _createElementVNode$2("path", { d: "M8 5.5v13L19 12z" }, null, -1)
            ]))]))
      ], 8, _hoisted_2$2),
      _createElementVNode$2("button", {
        title: "下一首",
        onClick: _cache[2] || (_cache[2] = _withModifiers$2($event => (playNext()), ["stop"]))
      }, [...(_cache[23] || (_cache[23] = [
        _createElementVNode$2("svg", {
          viewBox: "0 0 24 24",
          "aria-hidden": "true"
        }, [
          _createElementVNode$2("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
        ], -1)
      ]))]),
      _cache[27] || (_cache[27] = _createElementVNode$2("span", { class: "mp-fl-sep" }, null, -1)),
      _createElementVNode$2("button", {
        title: "进入播放页",
        onClick: _cache[3] || (_cache[3] = _withModifiers$2($event => (openPlayerPage()), ["stop"]))
      }, [...(_cache[24] || (_cache[24] = [
        _createElementVNode$2("svg", {
          viewBox: "0 0 24 24",
          "aria-hidden": "true"
        }, [
          _createElementVNode$2("path", { d: "M9 5v2h6.6L4.6 18l1.4 1.4L17 8.4V15h2V5H9z" })
        ], -1)
      ]))]),
      _createElementVNode$2("button", {
        class: _normalizeClass$2({ on: _unref$2(miniBarVisible) }),
        title: _unref$2(miniBarVisible) ? '隐藏迷你条' : '显示迷你条',
        onClick: _cache[4] || (_cache[4] = _withModifiers$2($event => (_unref$2(toggleMiniBar)()), ["stop"]))
      }, [...(_cache[25] || (_cache[25] = [
        _createElementVNode$2("svg", {
          viewBox: "0 0 24 24",
          "aria-hidden": "true"
        }, [
          _createElementVNode$2("path", { d: "M4 7h16a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm1 2v6h14V9H5z" })
        ], -1)
      ]))], 10, _hoisted_5$2),
      _createElementVNode$2("div", _hoisted_6$2, [
        _createElementVNode$2("button", {
          class: _normalizeClass$2({ on: volOpen.value }),
          title: `音量 ${Math.round(_unref$2(volume) * 100)}%`,
          onClick: _cache[5] || (_cache[5] = _withModifiers$2($event => (volOpen.value = !volOpen.value), ["stop"]))
        }, [
          (_openBlock$2(), _createElementBlock$2("svg", _hoisted_8$2, [
            (_unref$2(volume) <= 0.001)
              ? (_openBlock$2(), _createElementBlock$2("path", _hoisted_9$2))
              : (_unref$2(volume) < 0.35)
                ? (_openBlock$2(), _createElementBlock$2("path", _hoisted_10$2))
                : (_openBlock$2(), _createElementBlock$2("path", _hoisted_11$2))
          ]))
        ], 10, _hoisted_7$2),
        (volOpen.value)
          ? (_openBlock$2(), _createElementBlock$2("div", {
              key: 0,
              class: "mp-fl-vol",
              onClick: _cache[8] || (_cache[8] = _withModifiers$2(() => {}, ["stop"])),
              onWheel: _withModifiers$2(onVolumeWheel, ["prevent"])
            }, [
              _createElementVNode$2("button", {
                class: "mp-fl-step mp-vol-mute",
                title: isMuted.value ? '取消静音' : '静音',
                onClick: _withModifiers$2(toggleMute, ["stop"])
              }, [
                (_openBlock$2(), _createElementBlock$2("svg", _hoisted_13$2, [
                  (isMuted.value)
                    ? (_openBlock$2(), _createElementBlock$2("path", _hoisted_14$2))
                    : (_openBlock$2(), _createElementBlock$2("path", _hoisted_15$2))
                ]))
              ], 8, _hoisted_12$2),
              _createElementVNode$2("button", {
                class: "mp-fl-step",
                title: "减小音量",
                onClick: _cache[6] || (_cache[6] = _withModifiers$2($event => (nudgeVolume(-0.05)), ["stop"]))
              }, "−"),
              _createElementVNode$2("input", {
                type: "range",
                min: "0",
                max: "100",
                value: Math.round(_unref$2(volume) * 100),
                onInput: onVolumeInput
              }, null, 40, _hoisted_16$2),
              _createElementVNode$2("span", null, _toDisplayString$2(Math.round(_unref$2(volume) * 100)) + "%", 1),
              _createElementVNode$2("button", {
                class: "mp-fl-step",
                title: "增大音量",
                onClick: _cache[7] || (_cache[7] = _withModifiers$2($event => (nudgeVolume(0.05)), ["stop"]))
              }, "+")
            ], 32))
          : _createCommentVNode$2("", true)
      ]),
      _createElementVNode$2("button", {
        class: _normalizeClass$2({ on: locked.value }),
        title: locked.value ? '解锁（允许拖动）' : '锁定',
        onClick: _withModifiers$2(toggleLock, ["stop"])
      }, [
        (_openBlock$2(), _createElementBlock$2("svg", _hoisted_18$2, [
          (locked.value)
            ? (_openBlock$2(), _createElementBlock$2("path", _hoisted_19$2))
            : (_openBlock$2(), _createElementBlock$2("path", _hoisted_20$2))
        ]))
      ], 10, _hoisted_17$2),
      _createElementVNode$2("button", {
        class: _normalizeClass$2({ on: colorOpen.value }),
        title: "调色",
        onClick: _cache[9] || (_cache[9] = _withModifiers$2($event => {colorOpen.value = !colorOpen.value; revealTools();}, ["stop"]))
      }, [...(_cache[26] || (_cache[26] = [
        _createElementVNode$2("svg", {
          viewBox: "0 0 24 24",
          "aria-hidden": "true"
        }, [
          _createElementVNode$2("path", { d: "M12 3a9 9 0 1 0 0 18h1.6a2.4 2.4 0 0 0 0-4.8H13a2 2 0 0 1 0-4h4.4A4.6 4.6 0 0 0 22 7.6C22 5 17.5 3 12 3zM7.5 9a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm2-3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z" })
        ], -1)
      ]))], 2),
      _createElementVNode$2("button", {
        class: "mp-fl-close",
        title: "关闭悬浮歌词",
        onClick: _cache[10] || (_cache[10] = _withModifiers$2($event => (_unref$2(hideFloatingLyrics)()), ["stop"]))
      }, "✕")
    ], 512), [
      [_vShow$1, controlsVisible.value]
    ]),
    (colorOpen.value)
      ? (_openBlock$2(), _createElementBlock$2("div", {
          key: 1,
          class: "mp-fl-color",
          onClick: _cache[18] || (_cache[18] = _withModifiers$2(() => {}, ["stop"]))
        }, [
          _createElementVNode$2("label", null, [
            _cache[28] || (_cache[28] = _createTextVNode$1("原文", -1)),
            _withDirectives$1(_createElementVNode$2("input", {
              "onUpdate:modelValue": _cache[11] || (_cache[11] = $event => ((style.value.color) = $event)),
              type: "color"
            }, null, 512), [
              [_vModelText$1, style.value.color]
            ])
          ]),
          _createElementVNode$2("label", null, [
            _cache[29] || (_cache[29] = _createTextVNode$1("翻译", -1)),
            _withDirectives$1(_createElementVNode$2("input", {
              "onUpdate:modelValue": _cache[12] || (_cache[12] = $event => ((style.value.transColor) = $event)),
              type: "color"
            }, null, 512), [
              [_vModelText$1, style.value.transColor]
            ])
          ]),
          _createElementVNode$2("label", _hoisted_21$2, [
            _cache[30] || (_cache[30] = _createTextVNode$1("字号", -1)),
            _withDirectives$1(_createElementVNode$2("input", {
              "onUpdate:modelValue": _cache[13] || (_cache[13] = $event => ((style.value.size) = $event)),
              type: "range",
              min: "14",
              max: "30"
            }, null, 512), [
              [
                _vModelText$1,
                style.value.size,
                void 0,
                { number: true }
              ]
            ]),
            _createElementVNode$2("b", null, _toDisplayString$2(style.value.size), 1)
          ]),
          _createElementVNode$2("label", _hoisted_22$2, [
            _cache[31] || (_cache[31] = _createTextVNode$1("译文", -1)),
            _withDirectives$1(_createElementVNode$2("input", {
              "onUpdate:modelValue": _cache[14] || (_cache[14] = $event => ((style.value.transSize) = $event)),
              type: "range",
              min: "10",
              max: "26"
            }, null, 512), [
              [
                _vModelText$1,
                style.value.transSize,
                void 0,
                { number: true }
              ]
            ]),
            _createElementVNode$2("b", null, _toDisplayString$2(style.value.transSize), 1)
          ]),
          _createElementVNode$2("label", _hoisted_23$2, [
            _cache[32] || (_cache[32] = _createTextVNode$1("宽度", -1)),
            _withDirectives$1(_createElementVNode$2("input", {
              "onUpdate:modelValue": _cache[15] || (_cache[15] = $event => ((style.value.width) = $event)),
              type: "range",
              min: "280",
              max: "1000",
              step: "20"
            }, null, 512), [
              [
                _vModelText$1,
                style.value.width,
                void 0,
                { number: true }
              ]
            ]),
            _createElementVNode$2("b", null, _toDisplayString$2(style.value.width), 1)
          ]),
          _createElementVNode$2("label", _hoisted_24$2, [
            _withDirectives$1(_createElementVNode$2("input", {
              "onUpdate:modelValue": _cache[16] || (_cache[16] = $event => ((style.value.showTrans) = $event)),
              type: "checkbox"
            }, null, 512), [
              [_vModelCheckbox$1, style.value.showTrans]
            ]),
            _cache[33] || (_cache[33] = _createTextVNode$1("显示译文", -1))
          ]),
          _createElementVNode$2("button", {
            class: "mp-fl-save",
            onClick: _cache[17] || (_cache[17] = $event => {saveStyle(); colorOpen.value = false;})
          }, "保存")
        ]))
      : _createCommentVNode$2("", true),
    (line.value)
      ? (_openBlock$2(), _createElementBlock$2("div", {
          key: 2,
          class: "mp-fl-line",
          style: _normalizeStyle$2(lineBoxStyle.value)
        }, [
          _createElementVNode$2("div", _hoisted_25$2, _toDisplayString$2(line.value.text), 1)
        ], 4))
      : (_openBlock$2(), _createElementBlock$2("div", {
          key: 3,
          class: "mp-fl-line mp-fl-empty",
          style: _normalizeStyle$2(lineBoxStyle.value)
        }, "未在播放", 4)),
    (line.value?.trans && style.value.showTrans)
      ? (_openBlock$2(), _createElementBlock$2("div", {
          key: 4,
          class: "mp-fl-trans",
          style: _normalizeStyle$2(transBoxStyle.value)
        }, _toDisplayString$2(line.value.trans), 5))
      : _createCommentVNode$2("", true)
  ], 38))
}
}

};
const FloatingLyrics = /*#__PURE__*/_export_sfc(_sfc_main$2, [['__scopeId',"data-v-8869f4c7"]]);

/**
 * 悬浮歌词宿主：与迷你条一样独立挂载到 body，
 * 迷你化时自动出现，进入插件界面时自动隐藏。
 */
const {createApp: createApp$1,ref: ref$3} = await importShared('vue');

/** 用户是否开启悬浮歌词（迷你条上的歌词按钮状态，会记住到下次打开）。 */
const LYRIC_ON_KEY = 'mp_float_lyrics_on';
const floatingLyricsVisible = ref$3(loadLyricSwitch());

let hostEl$1 = null;
let app$1 = null;
let mounted = false;
let savedApi$1 = null;
let savedPluginId$1 = 'MusicPlayer';

function loadLyricSwitch() {
  try {
    return localStorage.getItem(LYRIC_ON_KEY) === '1'
  } catch {
    return false
  }
}

function saveLyricSwitch(value) {
  try {
    localStorage.setItem(LYRIC_ON_KEY, value ? '1' : '0');
  } catch {
    /* 忽略 */
  }
}

function mountFloatingLyrics() {
  if (mounted) return
  hostEl$1 = document.createElement('div');
  hostEl$1.id = 'mp-floating-lyrics';
  document.body.appendChild(hostEl$1);
  app$1 = createApp$1(FloatingLyrics, {
    api: savedApi$1,
    pluginId: savedPluginId$1,
  });
  app$1.mount(hostEl$1);
  mounted = true;
}

function unmountFloatingLyrics() {
  if (!mounted) return
  try {
    app$1?.unmount();
  } catch {
    /* 忽略 */
  }
  app$1 = null;
  if (hostEl$1) {
    hostEl$1.remove();
    hostEl$1 = null;
  }
  mounted = false;
}

/** 显示悬浮歌词（迷你化时自动调用，或点迷你条歌词按钮）。 */
function showFloatingLyrics(api, pluginId = 'MusicPlayer') {
  if (api) savedApi$1 = api;
  if (pluginId) savedPluginId$1 = pluginId;
  floatingLyricsVisible.value = true;
  saveLyricSwitch(true);
  mountFloatingLyrics();
}

/** 彻底关闭悬浮歌词（用户点歌词按钮或 ✕、清空播放）。 */
function hideFloatingLyrics() {
  floatingLyricsVisible.value = false;
  saveLyricSwitch(false);
  unmountFloatingLyrics();
}

/** 进入插件界面时暂时隐藏，保留开关状态。 */
function suspendFloatingLyrics() {
  unmountFloatingLyrics();
}

/** 回到迷你条时恢复显示（之前开着才会恢复）。 */
function resumeFloatingLyrics() {
  if (!floatingLyricsVisible.value) return
  mountFloatingLyrics();
}

/** 开关悬浮歌词。 */
function toggleFloatingLyrics(api, pluginId = 'MusicPlayer') {
  if (floatingLyricsVisible.value) hideFloatingLyrics();
  else showFloatingLyrics(api, pluginId);
}

/**
 * 投送状态单一数据源：播放页、迷你条、系统媒体键都从这里读取设备状态。
 * 所有投送命令串行发送，避免快速点击造成 play/pause 反序。
 */
const {ref: ref$2} = await importShared('vue');

/** 设备真实传输状态：PLAYING / PAUSED_PLAYBACK / STOPPED / TRANSITIONING / UNKNOWN ... */
const castTransportState = ref$2('');
/** 在线歌曲投送时设备实际拉到的格式（flac / mp3） */
const castOnlineCodec = ref$2('');
/** 是否有投送命令正在执行 */
const castCommandPending = ref$2(false);

const ACTIVE_STATES = ['PLAYING', 'TRANSITIONING'];
let commandChain = Promise.resolve();

function applyCastSession(session) {
  if (!session || typeof session !== 'object') return
  castTransportState.value = String(session.transport_state || '').toUpperCase();
  castOnlineCodec.value = String(session.online_codec || '');
}

function resetCastState() {
  castTransportState.value = '';
  castOnlineCodec.value = '';
}

/** 设备是否真的在播放（以设备回报状态为准，不看本地乐观值）。 */
function isCastPlaying() {
  return ACTIVE_STATES.includes(castTransportState.value)
}

/** 串行发送投送控制命令；失败会抛出错误，由调用方处理。 */
function sendCastCommand(api, payload) {
  const run = async () => {
    castCommandPending.value = true;
    try {
      return await client.post(api, '/cast/control', payload)
    } finally {
      castCommandPending.value = false;
    }
  };
  commandChain = commandChain.then(run, run);
  return commandChain
}

const {normalizeStyle:_normalizeStyle$1,createElementVNode:_createElementVNode$1,withModifiers:_withModifiers$1,openBlock:_openBlock$1,createElementBlock:_createElementBlock$1,createCommentVNode:_createCommentVNode$1,toDisplayString:_toDisplayString$1,unref:_unref$1,normalizeClass:_normalizeClass$1,renderList:_renderList$1,Fragment:_Fragment$1,withKeys:_withKeys$1} = await importShared('vue');


const _hoisted_1$1 = { class: "mp-float-body" };
const _hoisted_2$1 = ["src"];
const _hoisted_3$1 = {
  key: 1,
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_4$1 = { class: "mp-float-time" };
const _hoisted_5$1 = { class: "mp-float-tools" };
const _hoisted_6$1 = { class: "mp-float-controls" };
const _hoisted_7$1 = ["title"];
const _hoisted_8$1 = {
  key: 0,
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_9$1 = {
  key: 1,
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_10$1 = { class: "mp-float-extras" };
const _hoisted_11$1 = ["title"];
const _hoisted_12$1 = ["title"];
const _hoisted_13$1 = {
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_14$1 = ["d"];
const _hoisted_15$1 = ["title"];
const _hoisted_16$1 = { class: "mp-float-volwrap" };
const _hoisted_17$1 = ["title"];
const _hoisted_18$1 = {
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_19$1 = {
  key: 0,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z"
};
const _hoisted_20$1 = {
  key: 1,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z"
};
const _hoisted_21$1 = {
  key: 2,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 3.2v2.1a6.9 6.9 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"
};
const _hoisted_22$1 = ["title"];
const _hoisted_23$1 = {
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_24$1 = {
  key: 0,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z"
};
const _hoisted_25$1 = {
  key: 1,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z"
};
const _hoisted_26$1 = ["value"];
const _hoisted_27$1 = {
  key: 1,
  class: "mp-float-pop"
};
const _hoisted_28$1 = { class: "mp-pop-head" };
const _hoisted_29$1 = { class: "mp-pop-list" };
const _hoisted_30$1 = ["onClick", "onKeydown"];
const _hoisted_31$1 = { class: "mp-pop-cover" };
const _hoisted_32$1 = ["src"];
const _hoisted_33$1 = { key: 1 };
const _hoisted_34$1 = { class: "mp-pop-main" };
const _hoisted_35$1 = { class: "mp-pop-dur" };
const _hoisted_36$1 = { class: "mp-pop-acts" };
const _hoisted_37$1 = ["onClick"];
const _hoisted_38$1 = ["onClick"];
const _hoisted_39$1 = ["onClick"];
const _hoisted_40$1 = ["onClick"];
const _hoisted_41$1 = {
  key: 0,
  class: "mp-pop-more"
};
const _hoisted_42$1 = ["onClick"];
const _hoisted_43$1 = ["onClick"];
const _hoisted_44$1 = ["onClick"];
const _hoisted_45$1 = {
  key: 0,
  class: "mp-pop-empty"
};
const _hoisted_46$1 = {
  key: 2,
  class: "mp-float-pop"
};
const _hoisted_47$1 = { class: "mp-pop-head" };
const _hoisted_48$1 = ["disabled"];
const _hoisted_49$1 = { class: "mp-pop-list" };
const _hoisted_50$1 = { key: 0 };
const _hoisted_51$1 = ["disabled", "onClick"];
const _hoisted_52$1 = { key: 0 };
const _hoisted_53$1 = {
  key: 0,
  class: "mp-pop-empty"
};
const _hoisted_54$1 = {
  key: 3,
  class: "mp-float-hint"
};

const {computed: computed$1,nextTick: nextTick$1,onBeforeUnmount: onBeforeUnmount$1,onMounted: onMounted$1,ref: ref$1,watch: watch$1} = await importShared('vue');


const _sfc_main$1 = {
  __name: 'MiniBar',
  props: {
  api: { type: Object, default: null },
  pluginId: { type: String, default: 'MusicPlayer' },
},
  emits: ['expand', 'dismiss'],
  setup(__props, { emit: __emit }) {

/**
 * 悬浮迷你播放条：插件弹窗最小化后挂在页面右下角，
 * 与 playback 单例共享播放状态，不依赖弹窗生命周期。
 */
const props = __props;
const emit = __emit;

const rootRef = ref$1(null);
const panel = ref$1('');
const hint = ref$1('');
let hintTimer = null;

// 拖动位置用相对默认停靠点的偏移保存，宽屏/窄屏都能约束回可视区
const offset = ref$1(loadOffset());
const barTop = ref$1(Number.POSITIVE_INFINITY);
const dragging = ref$1(false);
const rootStyle = computed$1(() =>
  offset.value ? { transform: `translate(${offset.value.dx}px, ${offset.value.dy}px)` } : {},
);
const popDown = computed$1(() => barTop.value < 300);
const moreIndex = ref$1(-1);
let dragState = null;
let suppressClick = false;

const coverUrl = computed$1(() => (current.value?.cover_url ? client.assetUrl(current.value.cover_url) : ''));
function displayTitle(track) {
  if (!track) return ''
  const name = String(track.title || '');
  const zh = String(track.title_zh || '').trim();
  return zh && zh !== name.trim() ? `${name} · ${zh}` : name
}
const title = computed$1(() => displayTitle(current.value) || '未在播放');
const subtitle = computed$1(() => {
  const track = current.value;
  if (!track) return '打开音乐库挑选歌曲'
  const base = [track.artist, track.album].filter(Boolean).join(' · ') || '未知艺人';
  // 投送时明确显示输出设备，方便最小化后确认声音在哪台设备上
  if (castOutput.value === 'device') {
    return `投送 · ${castDevice.value?.name || '播放设备'} · ${base}`
  }
  const online = String(track.source || '').startsWith('netease') || String(track.id || '').startsWith('netease:');
  return online ? `网易云 · ${base}` : base
});
const clock = ref$1(Date.now());
let clockTimer = null;
let castPollAt = 0;
// 投送时设备每 4 秒回报一次进度，外推成平滑进度
const displayProgress = computed$1(() => {
  if (castOutput.value !== 'device' || !isCastPlaying()) return progress.value
  const extra = Math.max(0, (clock.value - castPollAt) / 1000);
  const total = Number(duration.value) || 0;
  const value = progress.value + extra;
  return total > 0 ? Math.min(total, value) : value
});
const progressPct = computed$1(() =>
  duration.value ? Math.min(100, Math.max(0, (displayProgress.value / duration.value) * 100)) : 0,
);

const liked = ref$1(loadLiked());
const isNeteaseTrack = computed$1(() => {
  const track = current.value;
  if (!track) return false
  return String(track.source || '') === 'netease' || String(track.id || '').startsWith('netease:')
});
const isLiked = computed$1(() => {
  const track = current.value;
  if (!track) return false
  // 网易云曲目以服务端下发的 liked 为准（歌单/我喜欢列表都会带）
  if (isNeteaseTrack.value) return !!track.liked
  return liked.value.includes(track.id)
});

const PLAY_MODE_PATHS = {
  list: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  single:
    'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-6V9h-1l-2 1v1h1.5v3H11v1h4v-1h-1.5z',
  shuffle:
    'M10.6 9.2 5.4 4 4 5.4l5.2 5.2 1.4-1.4zM14.5 4l2 2L4 18.6 5.4 20 17.9 7.5 20 9.5V4h-5.5zm.3 9.4-1.4 1.4 3.1 3.2L14.5 20H20v-5.5l-2 2-3.2-3.1z',
};
const playModePath = computed$1(() => PLAY_MODE_PATHS[playMode.value] || PLAY_MODE_PATHS.list);
const playModeTitle = computed$1(() =>
  playMode.value === 'single' ? '单曲循环' : playMode.value === 'shuffle' ? '随机播放' : '列表循环',
);

function loadLiked() {
  try {
    return JSON.parse(localStorage.getItem('mp_music_liked') || '[]')
  } catch {
    return []
  }
}

function fmt(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const value = Math.floor(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
}

function showHint(text) {
  hint.value = text;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => (hint.value = ''), 1400);
}

function onSeek(event) {
  if (!duration.value || castOutput.value === 'device') return
  const rect = event.currentTarget.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  seekTo(ratio * duration.value);
}

function hideCover(event) {
  event.target.style.display = 'none';
}

/* ------------------------------------------------------------------ 自由拖动 */
function loadOffset() {
  try {
    const raw = JSON.parse(localStorage.getItem('mp_mini_offset') || 'null');
    if (raw && Number.isFinite(raw.dx) && Number.isFinite(raw.dy)) {
      return { dx: raw.dx, dy: raw.dy }
    }
  } catch {
    /* 忽略 */
  }
  return null
}

function measureTop() {
  if (rootRef.value) barTop.value = rootRef.value.getBoundingClientRect().top;
}

/** 把悬浮条挪回可视区（用 visualViewport 兼容手机地址栏/底部工具栏）。 */
function clampToViewport() {
  if (!rootRef.value) return
  const rect = rootRef.value.getBoundingClientRect();
  const vv = window.visualViewport;
  const vLeft = vv ? vv.offsetLeft : 0;
  const vTop = vv ? vv.offsetTop : 0;
  const vRight = vv ? vv.offsetLeft + vv.width : window.innerWidth;
  const vBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
  const dx = offset.value?.dx || 0;
  const dy = offset.value?.dy || 0;
  let nextDx = dx;
  let nextDy = dy;
  if (rect.left < vLeft + 8) nextDx = dx + (vLeft + 8 - rect.left);
  else if (rect.right > vRight - 8) nextDx = dx + (vRight - 8 - rect.right);
  if (rect.top < vTop + 8) nextDy = dy + (vTop + 8 - rect.top);
  else if (rect.bottom > vBottom - 8) nextDy = dy + (vBottom - 8 - rect.bottom);
  if (nextDx !== dx || nextDy !== dy) {
    offset.value = { dx: nextDx, dy: nextDy };
    nextTick$1(measureTop);
    return
  }
  barTop.value = rect.top;
}

function onPointerDown(event) {
  if (event.button !== 0 || !rootRef.value) return
  // 进度条保留点击跳转
  if (event.target.closest('.mp-float-progress')) return
  dragState = {
    sx: event.clientX,
    sy: event.clientY,
    dx: offset.value?.dx || 0,
    dy: offset.value?.dy || 0,
    moved: false,
  };
  suppressClick = false;
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp, { once: true });
}

function onPointerMove(event) {
  if (!dragState) return
  const moveX = event.clientX - dragState.sx;
  const moveY = event.clientY - dragState.sy;
  if (!dragState.moved && Math.hypot(moveX, moveY) < 4) return
  if (!dragState.moved) {
    dragState.moved = true;
    dragging.value = true;
  }
  suppressClick = true;
  offset.value = { dx: dragState.dx + moveX, dy: dragState.dy + moveY };
  clampToViewport();
  event.preventDefault();
}

function onPointerUp() {
  window.removeEventListener('pointermove', onPointerMove);
  if (dragState?.moved) {
    clampToViewport();
    try {
      localStorage.setItem('mp_mini_offset', JSON.stringify(offset.value || { dx: 0, dy: 0 }));
    } catch {
      /* 忽略 */
    }
    nextTick$1(measureTop);
  }
  dragging.value = false;
  dragState = null;
  setTimeout(() => (suppressClick = false), 0);
}

function onRootClickCapture(event) {
  if (!suppressClick) return
  event.preventDefault();
  event.stopPropagation();
  suppressClick = false;
}

function onWindowResize() {
  clampToViewport();
  nextTick$1(measureTop);
}

function togglePanel(name) {
  panel.value = panel.value === name ? '' : name;
  moreIndex.value = -1;
  if (panel.value === 'cast') loadCastDevices(false);
}

function cycleMode() {
  const order = ['list', 'single', 'shuffle'];
  playMode.value = order[(order.indexOf(playMode.value) + 1) % order.length];
  showHint(playModeTitle.value);
}

/** 停止播放并清空队列；迷你条保留，悬浮歌词因为没在播放会自动隐藏。 */
function clearAll() {
  // 通知后端切回网页并清空投送会话队列，避免重进插件时恢复旧歌
  client.post(props.api, '/cast/output', { target: 'web', clear: true }).catch(() => {});
  castOutput.value = 'web';
  castDevice.value = null;
  resetCastState();
  queue.value = [];
  currentIndex.value = -1;
  stop();
  clearPlaybackState();
  panel.value = '';
  showHint('已停止播放');
}

function toggleLyrics() {
  toggleFloatingLyrics(props.api, props.pluginId);
}

const volOpen = ref$1(false);
const isMuted = computed$1(() => volume.value <= 0.001);
let preMuteVolume = 0.5;

function onVolumeInput(event) {
  const percent = Number(event.target.value);
  volume.value = Math.min(1, Math.max(0, percent / 100));
}

function nudgeVolume(delta) {
  volume.value = Math.min(1, Math.max(0, volume.value + delta));
}

/** 弹窗里的静音按钮：静音前记住音量。 */
function toggleMute() {
  if (volume.value > 0.001) {
    preMuteVolume = volume.value;
    volume.value = 0;
  } else {
    volume.value = preMuteVolume > 0 ? preMuteVolume : 0.5;
  }
}

/** 电脑端：在弹出来的音量窗口里滚动滚轮调音量。 */
function onVolumeWheel(event) {
  nudgeVolume(event.deltaY < 0 ? 0.05 : -0.05);
}

async function toggleLike() {
  const track = current.value;
  if (!track) return
  // 网易云曲目：调真实接口，和插件页里的爱心保持一致
  if (isNeteaseTrack.value) {
    const sourceId = String(track.source_id || String(track.id || '').replace('netease:', ''));
    if (!sourceId) return
    const likedNow = !!track.liked;
    try {
      await client.post(props.api, '/netease/like', { track_id: sourceId, like: !likedNow });
      track.liked = !likedNow;
      showHint(likedNow ? '已取消喜欢' : '已加入我喜欢');
    } catch (error) {
      showHint(error.message || '操作失败');
    }
    return
  }
  if (liked.value.includes(track.id)) {
    liked.value = liked.value.filter((id) => id !== track.id);
    showHint('已取消喜欢');
  } else {
    liked.value = [...liked.value, track.id];
    showHint('已加入我喜欢');
  }
  try {
    localStorage.setItem('mp_music_liked', JSON.stringify(liked.value));
  } catch {
    /* 忽略 */
  }
}

async function selectTrack(index) {
  panel.value = '';
  moreIndex.value = -1;
  currentIndex.value = index;
  if (castOutput.value === 'device') {
    const track = current.value;
    if (!track) return
    try {
      await submitCastQueue();
      await client.post(props.api, '/cast/play', {
        track_id: track.id,
        device_udn: castDevice.value?.udn || '',
        position: 0,
      });
      playing.value = true;
    } catch {
      showHint('投送播放失败');
    }
    return
  }
  play();
}

/* ------------------------------------------------------------------ 播放列表编辑 */
function syncCastQueue() {
  if (castOutput.value === 'device') submitCastQueue().catch(() => {});
}

/** 把歌曲从 from 移到 to，并保持当前播放项不跳歌。 */
function moveQueue(from, to) {
  if (from === to || from < 0 || to < 0) return
  if (from >= queue.value.length || to >= queue.value.length) return
  const items = [...queue.value];
  const [item] = items.splice(from, 1);
  items.splice(to, 0, item);
  const current = currentIndex.value;
  let next = current;
  if (current === from) next = to;
  else if (from < current && to >= current) next = current - 1;
  else if (from > current && to <= current) next = current + 1;
  queue.value = items;
  currentIndex.value = next;
  moreIndex.value = -1;
  syncCastQueue();
}

function moveRow(index, delta) {
  moveQueue(index, index + delta);
}

function playThisNext(index) {
  if (index === currentIndex.value) {
    showHint('已经是当前歌曲');
    return
  }
  moveQueue(index, Math.min(queue.value.length - 1, Math.max(0, currentIndex.value + 1)));
  showHint('已设为下一首播放');
}

function moveRowToEnd(index) {
  moveQueue(index, queue.value.length - 1);
  showHint('已移到队列末尾');
}

function removeRow(index) {
  if (index < 0 || index >= queue.value.length) return
  const wasCurrent = index === currentIndex.value;
  const wasPlaying = playing.value;
  queue.value.splice(index, 1);
  moreIndex.value = -1;
  if (!queue.value.length) {
    currentIndex.value = -1;
    stop();
    if (castOutput.value === 'device') castControl('stop');
    return
  }
  if (index < currentIndex.value) {
    currentIndex.value -= 1;
    syncCastQueue();
    return
  }
  if (wasCurrent) {
    currentIndex.value = Math.min(index, queue.value.length - 1);
    if (castOutput.value === 'device') {
      const track = current.value;
      syncCastQueue();
      if (wasPlaying && track) {
        client
          .post(props.api, '/cast/play', {
            track_id: track.id,
            device_udn: castDevice.value?.udn || '',
            position: 0,
          })
          .then(() => {
            playing.value = true;
          })
          .catch(() => showHint('投送播放失败'));
      }
    } else if (wasPlaying) {
      play();
    } else {
      stop();
    }
    return
  }
  syncCastQueue();
}

function toggleMore(index) {
  moreIndex.value = moreIndex.value === index ? -1 : index;
}

/* ------------------------------------------------------------------ 投送设备 */
const castOutput = ref$1('web');
const castDevice = ref$1(null);
const castDevices = ref$1([]);
const castScanning = ref$1(false);
const castBusy = ref$1(false);
let castTimer = null;
// 投送时以设备真实状态显示播放/暂停图标；本地播放仍用播放内核状态
const activePlaying = computed$1(() => (castOutput.value === 'device' ? isCastPlaying() : playing.value));

function subnetHint() {
  const host = String(location.hostname || '');
  const match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  return match ? `${match[1]}.${match[2]}.${match[3]}.0/24` : ''
}

/** 当前设备是否就是这一行（udn 优先、名字兜底），用于绿色「当前」标记 */
function isCurrentCast(device) {
  const cur = castDevice.value;
  if (!cur || !device) return false
  if (cur.udn && device.udn) return cur.udn === device.udn
  return !!cur.name && cur.name === device.name
}

/** 设备列表可能没刷新到当前设备，先补进去，保证输出列表里能看到「当前」 */
function ensureCastDevice(device) {
  if (!device?.udn) return
  if (castDevices.value.some((item) => item.udn === device.udn)) return
  castDevices.value = [device, ...castDevices.value];
}

async function loadCastState() {
  try {
    const el = getExistingAudio();
    const localActive = !!el && !el.paused && !el.ended;
    const data = await client.get(props.api, '/cast/state');
    const session = data.session || {};
    // 只要服务端会话仍指向设备输出就恢复；刚最小化时设备可能正好处于切换/暂停间隙，
    // 不能因为 transport 暂时是 STOPPED 就把投送输出丢掉
    if (session.output === 'device' && !localActive) {
      castOutput.value = 'device';
      castDevice.value = { udn: session.device_udn || '', name: session.device_name || '投送设备' };
      ensureCastDevice(castDevice.value);
      progress.value = Number(session.position_sec) || 0;
      duration.value = Number(session.duration_sec) || 0;
      castPollAt = Date.now();
      applyCastSession(session);
      playing.value = isCastPlaying();
      if (Array.isArray(data.tracks) && data.tracks.length && !queue.value.length) {
        queue.value = data.tracks;
        currentIndex.value = Math.min(Number(session.index) || 0, data.tracks.length - 1);
      }
    }
    if (Array.isArray(data.devices) && data.devices.length) castDevices.value = data.devices;
  } catch {
    /* 忽略：投送状态读取失败不影响本地播放 */
  }
}

async function loadCastDevices(scan = false) {
  castScanning.value = true;
  try {
    const data = scan
      ? await client.post(props.api, '/cast/devices/refresh', { subnet: subnetHint() })
      : await client.get(props.api, '/cast/devices');
    if (Array.isArray(data.devices)) castDevices.value = data.devices;
    ensureCastDevice(castDevice.value);
    if (scan && data.scanning) {
      setTimeout(() => {
        if (rootRef.value) loadCastDevices(false);
      }, 1600);
    }
  } catch (error) {
    showHint(error.message || '设备搜索失败');
  } finally {
    castScanning.value = false;
  }
}

async function submitCastQueue() {
  if (!queue.value.length) return
  await client.post(props.api, '/cast/queue', {
    queue: queue.value.map((item) => item.id),
    tracks: queue.value,
    index: Math.max(0, currentIndex.value),
    shuffle_seed: 0,
  });
}

async function chooseDevice(device) {
  if (!device?.udn || castBusy.value) return
  if (device.online === false) {
    showHint('设备当前离线，点刷新重试');
    return
  }
  castBusy.value = true;
  // 先淡出本地音频，等声量归零后再置为投送播放态
  await pauseWithFade();
  try {
    await submitCastQueue();
    const result = await client.post(props.api, '/cast/output', {
      target: 'device',
      device_udn: device.udn,
      track_id: current.value?.id || '',
      position: progress.value || 0,
      tracks: queue.value,
    });
    castOutput.value = 'device';
    castDevice.value = device;
    applyCastSession(result?.session);
    castPollAt = Date.now();
    panel.value = '';
    showHint(`已投送到 ${device.name}`);
  } catch (error) {
    showHint(error.message || '投送失败');
  } finally {
    castBusy.value = false;
  }
}

async function chooseWeb() {
  if (castBusy.value) return
  castBusy.value = true;
  const position = progress.value || 0;
  try {
    await client.post(props.api, '/cast/output', { target: 'web' });
    castOutput.value = 'web';
    castDevice.value = null;
    resetCastState();
    panel.value = '';
    const track = current.value;
    if (track?.stream_url) {
      const el = getAudio();
      el.src = client.assetUrl(track.stream_url);
      el.dataset.trackId = String(track.id);
      el.currentTime = Math.max(0, position);
      resumeWithFade();
    }
    showHint('已切回网页播放');
  } catch (error) {
    showHint(error.message || '切换失败');
  } finally {
    castBusy.value = false;
  }
}

async function castControl(action, value) {
  try {
    const payload = value === undefined ? { action } : { action, value };
    const data = await sendCastCommand(props.api, payload);
    applyCastSession(data?.session);
    playing.value = isCastPlaying();
    return data
  } catch (error) {
    showHint(error.message || '投送控制失败');
    return null
  }
}

async function togglePlayback() {
  if (castOutput.value === 'device') {
    if (castCommandPending.value) return
    await castControl(isCastPlaying() ? 'pause' : 'play');
    return
  }
  toggle();
}

function playPrev() {
  if (castOutput.value === 'device') {
    castControl('prev');
    return
  }
  prev();
}

function playNext() {
  if (castOutput.value === 'device') {
    castControl('next');
    return
  }
  next();
}

async function pollCast() {
  if (castOutput.value !== 'device') return
  try {
    const data = await client.get(props.api, '/cast/status');
    const session = data.session || {};
    progress.value = Number(session.position_sec) || 0;
    duration.value = Number(session.duration_sec) || duration.value;
    castPollAt = Date.now();
    if (!castCommandPending.value) {
      applyCastSession(session);
      playing.value = isCastPlaying();
    }
    if (Array.isArray(session.queue) && session.queue.length) {
      const index = Number(session.index) || 0;
      currentIndex.value = index;
      if (data.track) {
        const found = queue.value.findIndex((item) => item.id === data.track.id);
        if (found >= 0) {
          currentIndex.value = found;
        } else if (queue.value[index]?.id !== data.track.id) {
          const nextQueue = [...queue.value];
          nextQueue[index] = data.track;
          queue.value = nextQueue;
        }
      }
    }
  } catch {
    /* 静默失败，下一轮继续 */
  }
}

function onDocumentPointerDown(event) {
  if (!rootRef.value) return
  if (!rootRef.value.contains(event.target)) {
    panel.value = '';
    volOpen.value = false;
  }
}
watch$1(castOutput, (value) => {
  if (castTimer) clearInterval(castTimer);
  castTimer = value === 'device' ? setInterval(pollCast, 4000) : null;
});

onMounted$1(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown);
  window.addEventListener('resize', onWindowResize);
  window.visualViewport?.addEventListener('resize', onWindowResize);
  nextTick$1(() => {
    clampToViewport();
    measureTop();
  });
  clockTimer = setInterval(() => {
    clock.value = Date.now();
  }, 250);
  loadCastState();
});

onBeforeUnmount$1(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  window.removeEventListener('resize', onWindowResize);
  window.visualViewport?.removeEventListener('resize', onWindowResize);
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  clearTimeout(hintTimer);
  if (castTimer) clearInterval(castTimer);
  if (clockTimer) clearInterval(clockTimer);
});

return (_ctx, _cache) => {
  return (_openBlock$1(), _createElementBlock$1("div", {
    ref_key: "rootRef",
    ref: rootRef,
    class: _normalizeClass$1(["mp-float", { 'pop-down': popDown.value, dragging: dragging.value }]),
    style: _normalizeStyle$1(rootStyle.value),
    role: "complementary",
    "aria-label": "音乐播放器悬浮条",
    onClickCapture: onRootClickCapture
  }, [
    _createElementVNode$1("div", {
      class: "mp-float-card",
      onPointerdown: onPointerDown
    }, [
      _createElementVNode$1("div", {
        class: "mp-float-progress",
        title: "点击跳转",
        onClick: _withModifiers$1(onSeek, ["stop"])
      }, [
        _createElementVNode$1("i", {
          style: _normalizeStyle$1({ width: `${progressPct.value}%` })
        }, null, 4)
      ]),
      _createElementVNode$1("div", _hoisted_1$1, [
        _createElementVNode$1("button", {
          class: "mp-float-cover",
          title: "打开完整播放器",
          onClick: _cache[0] || (_cache[0] = $event => (emit('expand')))
        }, [
          (coverUrl.value)
            ? (_openBlock$1(), _createElementBlock$1("img", {
                key: 0,
                src: coverUrl.value,
                alt: "",
                onError: hideCover
              }, null, 40, _hoisted_2$1))
            : (_openBlock$1(), _createElementBlock$1("svg", _hoisted_3$1, [...(_cache[10] || (_cache[10] = [
                _createElementVNode$1("path", { d: "M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" }, null, -1)
              ]))]))
        ]),
        _createElementVNode$1("button", {
          class: "mp-float-meta",
          title: "打开完整播放器",
          onClick: _cache[1] || (_cache[1] = $event => (emit('expand')))
        }, [
          _createElementVNode$1("b", null, _toDisplayString$1(title.value), 1),
          _createElementVNode$1("i", null, _toDisplayString$1(subtitle.value), 1)
        ]),
        _createElementVNode$1("span", _hoisted_4$1, _toDisplayString$1(fmt(displayProgress.value)), 1),
        _createElementVNode$1("div", _hoisted_5$1, [
          _createElementVNode$1("div", _hoisted_6$1, [
            _createElementVNode$1("button", {
              title: "上一首",
              onClick: playPrev
            }, [...(_cache[11] || (_cache[11] = [
              _createElementVNode$1("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode$1("path", { d: "M6 5h2v14H6zM19 5.5v13L9 12z" })
              ], -1)
            ]))]),
            _createElementVNode$1("button", {
              class: "mp-float-play",
              title: activePlaying.value ? '暂停' : '播放',
              onClick: togglePlayback
            }, [
              (activePlaying.value)
                ? (_openBlock$1(), _createElementBlock$1("svg", _hoisted_8$1, [...(_cache[12] || (_cache[12] = [
                    _createElementVNode$1("path", { d: "M7 5h4v14H7zM13 5h4v14h-4z" }, null, -1)
                  ]))]))
                : (_openBlock$1(), _createElementBlock$1("svg", _hoisted_9$1, [...(_cache[13] || (_cache[13] = [
                    _createElementVNode$1("path", { d: "M8 5.5v13L19 12z" }, null, -1)
                  ]))]))
            ], 8, _hoisted_7$1),
            _createElementVNode$1("button", {
              title: "下一首",
              onClick: playNext
            }, [...(_cache[14] || (_cache[14] = [
              _createElementVNode$1("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode$1("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
              ], -1)
            ]))])
          ]),
          _createElementVNode$1("div", _hoisted_10$1, [
            _createElementVNode$1("button", {
              title: "停止并清空播放",
              onClick: clearAll
            }, [...(_cache[15] || (_cache[15] = [
              _createElementVNode$1("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode$1("path", { d: "M6 6h12v12H6z" })
              ], -1)
            ]))]),
            _createElementVNode$1("button", {
              class: _normalizeClass$1({ on: _unref$1(floatingLyricsVisible) }),
              title: _unref$1(floatingLyricsVisible) ? '关闭悬浮歌词' : '显示悬浮歌词',
              onClick: toggleLyrics
            }, [...(_cache[16] || (_cache[16] = [
              _createElementVNode$1("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode$1("path", { d: "M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.8L5 20.6V17H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2 4h12v1.8H6V9zm0 4h8v1.8H6V13z" })
              ], -1)
            ]))], 10, _hoisted_11$1),
            _createElementVNode$1("button", {
              title: playModeTitle.value,
              onClick: cycleMode
            }, [
              (_openBlock$1(), _createElementBlock$1("svg", _hoisted_13$1, [
                _createElementVNode$1("path", { d: playModePath.value }, null, 8, _hoisted_14$1)
              ]))
            ], 8, _hoisted_12$1),
            _createElementVNode$1("button", {
              class: _normalizeClass$1({ liked: isLiked.value }),
              title: isLiked.value ? '取消喜欢' : '我喜欢',
              onClick: toggleLike
            }, [...(_cache[17] || (_cache[17] = [
              _createElementVNode$1("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode$1("path", { d: "M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" })
              ], -1)
            ]))], 10, _hoisted_15$1),
            _createElementVNode$1("div", _hoisted_16$1, [
              _createElementVNode$1("button", {
                title: `音量 ${Math.round(_unref$1(volume) * 100)}%`,
                class: _normalizeClass$1({ on: volOpen.value }),
                onClick: _cache[2] || (_cache[2] = _withModifiers$1($event => (volOpen.value = !volOpen.value), ["stop"]))
              }, [
                (_openBlock$1(), _createElementBlock$1("svg", _hoisted_18$1, [
                  (_unref$1(volume) <= 0.001)
                    ? (_openBlock$1(), _createElementBlock$1("path", _hoisted_19$1))
                    : (_unref$1(volume) < 0.35)
                      ? (_openBlock$1(), _createElementBlock$1("path", _hoisted_20$1))
                      : (_openBlock$1(), _createElementBlock$1("path", _hoisted_21$1))
                ]))
              ], 10, _hoisted_17$1)
            ]),
            _createElementVNode$1("button", {
              class: _normalizeClass$1({ 'cast-on': castOutput.value === 'device', on: panel.value === 'cast' }),
              title: "播放输出",
              onClick: _cache[3] || (_cache[3] = $event => (togglePanel('cast')))
            }, [...(_cache[18] || (_cache[18] = [
              _createElementVNode$1("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode$1("path", { d: "M1 18v3h3a3 3 0 0 0-3-3zm0-4v2a7 7 0 0 1 7 7h2a9 9 0 0 0-9-9zm0-4v2a11 11 0 0 1 11 11h2A13 13 0 0 0 1 10zm20-7H3a2 2 0 0 0-2 2v3h2V5h18v14h-7v2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" })
              ], -1)
            ]))], 2),
            _createElementVNode$1("button", {
              class: _normalizeClass$1({ on: panel.value === 'queue' }),
              title: "播放列表",
              onClick: _cache[4] || (_cache[4] = $event => (togglePanel('queue')))
            }, [...(_cache[19] || (_cache[19] = [
              _createElementVNode$1("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode$1("path", { d: "M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18A3 3 0 1 0 19 17V8h3V6h-5z" })
              ], -1)
            ]))], 2)
          ])
        ]),
        _createElementVNode$1("button", {
          class: "mp-float-close",
          title: "收起悬浮条（音乐继续播放）",
          onClick: _cache[5] || (_cache[5] = $event => (emit('dismiss')))
        }, "✕")
      ])
    ], 32),
    (volOpen.value)
      ? (_openBlock$1(), _createElementBlock$1("div", {
          key: 0,
          class: "mp-float-vol",
          onClick: _cache[8] || (_cache[8] = _withModifiers$1(() => {}, ["stop"])),
          onWheel: _withModifiers$1(onVolumeWheel, ["prevent"])
        }, [
          _createElementVNode$1("button", {
            class: "mp-vol-step mp-vol-mute",
            title: isMuted.value ? '取消静音' : '静音',
            onClick: _withModifiers$1(toggleMute, ["stop"])
          }, [
            (_openBlock$1(), _createElementBlock$1("svg", _hoisted_23$1, [
              (isMuted.value)
                ? (_openBlock$1(), _createElementBlock$1("path", _hoisted_24$1))
                : (_openBlock$1(), _createElementBlock$1("path", _hoisted_25$1))
            ]))
          ], 8, _hoisted_22$1),
          _createElementVNode$1("button", {
            class: "mp-vol-step",
            title: "减小音量",
            onClick: _cache[6] || (_cache[6] = _withModifiers$1($event => (nudgeVolume(-0.05)), ["stop"]))
          }, "−"),
          _createElementVNode$1("input", {
            type: "range",
            min: "0",
            max: "100",
            value: Math.round(_unref$1(volume) * 100),
            onInput: onVolumeInput
          }, null, 40, _hoisted_26$1),
          _createElementVNode$1("span", null, _toDisplayString$1(Math.round(_unref$1(volume) * 100)) + "%", 1),
          _createElementVNode$1("button", {
            class: "mp-vol-step",
            title: "增大音量",
            onClick: _cache[7] || (_cache[7] = _withModifiers$1($event => (nudgeVolume(0.05)), ["stop"]))
          }, "+")
        ], 32))
      : _createCommentVNode$1("", true),
    (panel.value === 'queue')
      ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_27$1, [
          _createElementVNode$1("div", _hoisted_28$1, [
            _cache[20] || (_cache[20] = _createElementVNode$1("b", null, "播放列表", -1)),
            _createElementVNode$1("span", null, _toDisplayString$1(_unref$1(queue).length) + " 首", 1)
          ]),
          _createElementVNode$1("div", _hoisted_29$1, [
            (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(_unref$1(queue), (track, index) => {
              return (_openBlock$1(), _createElementBlock$1("div", {
                key: `${track.id}-${index}`,
                class: "mp-pop-row"
              }, [
                _createElementVNode$1("div", {
                  class: _normalizeClass$1(["mp-pop-track", { on: index === _unref$1(currentIndex) }]),
                  role: "button",
                  tabindex: "0",
                  onClick: $event => (selectTrack(index)),
                  onKeydown: _withKeys$1($event => (selectTrack(index)), ["enter"])
                }, [
                  _createElementVNode$1("span", _hoisted_31$1, [
                    (track.cover_url)
                      ? (_openBlock$1(), _createElementBlock$1("img", {
                          key: 0,
                          src: _unref$1(client).assetUrl(track.cover_url),
                          alt: "",
                          loading: "lazy",
                          onError: hideCover
                        }, null, 40, _hoisted_32$1))
                      : (_openBlock$1(), _createElementBlock$1("i", _hoisted_33$1, "♪"))
                  ]),
                  _createElementVNode$1("span", _hoisted_34$1, [
                    _createElementVNode$1("b", null, _toDisplayString$1(displayTitle(track)), 1),
                    _createElementVNode$1("i", null, _toDisplayString$1(track.artist || '—'), 1)
                  ]),
                  _createElementVNode$1("span", _hoisted_35$1, _toDisplayString$1(fmt(track.duration)), 1),
                  _createElementVNode$1("span", _hoisted_36$1, [
                    _createElementVNode$1("span", {
                      role: "button",
                      title: "上移",
                      class: _normalizeClass$1({ disabled: index === 0 }),
                      onClick: _withModifiers$1($event => (moveRow(index, -1)), ["stop"])
                    }, "▲", 10, _hoisted_37$1),
                    _createElementVNode$1("span", {
                      role: "button",
                      title: "下移",
                      class: _normalizeClass$1({ disabled: index === _unref$1(queue).length - 1 }),
                      onClick: _withModifiers$1($event => (moveRow(index, 1)), ["stop"])
                    }, "▼", 10, _hoisted_38$1),
                    _createElementVNode$1("span", {
                      role: "button",
                      title: "更多",
                      onClick: _withModifiers$1($event => (toggleMore(index)), ["stop"])
                    }, "⋯", 8, _hoisted_39$1),
                    _createElementVNode$1("span", {
                      role: "button",
                      title: "移出队列",
                      onClick: _withModifiers$1($event => (removeRow(index)), ["stop"])
                    }, "✕", 8, _hoisted_40$1)
                  ])
                ], 42, _hoisted_30$1),
                (moreIndex.value === index)
                  ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_41$1, [
                      _createElementVNode$1("button", {
                        onClick: _withModifiers$1($event => (playThisNext(index)), ["stop"])
                      }, "下一首播放", 8, _hoisted_42$1),
                      _createElementVNode$1("button", {
                        onClick: _withModifiers$1($event => (moveRowToEnd(index)), ["stop"])
                      }, "移到队列末尾", 8, _hoisted_43$1),
                      _createElementVNode$1("button", {
                        onClick: _withModifiers$1($event => (removeRow(index)), ["stop"])
                      }, "移出队列", 8, _hoisted_44$1)
                    ]))
                  : _createCommentVNode$1("", true)
              ]))
            }), 128)),
            (!_unref$1(queue).length)
              ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_45$1, "播放列表为空"))
              : _createCommentVNode$1("", true)
          ])
        ]))
      : _createCommentVNode$1("", true),
    (panel.value === 'cast')
      ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_46$1, [
          _createElementVNode$1("div", _hoisted_47$1, [
            _cache[21] || (_cache[21] = _createElementVNode$1("b", null, "播放输出", -1)),
            _createElementVNode$1("button", {
              disabled: castScanning.value,
              onClick: _cache[9] || (_cache[9] = $event => (loadCastDevices(true)))
            }, _toDisplayString$1(castScanning.value ? '搜索中…' : '刷新'), 9, _hoisted_48$1)
          ]),
          _createElementVNode$1("div", _hoisted_49$1, [
            _createElementVNode$1("button", {
              class: _normalizeClass$1(["mp-pop-cast", { on: castOutput.value === 'web' }]),
              onClick: chooseWeb
            }, [
              _cache[22] || (_cache[22] = _createElementVNode$1("i", { class: "mp-pop-radio" }, null, -1)),
              _cache[23] || (_cache[23] = _createElementVNode$1("span", null, "网页播放", -1)),
              (castOutput.value === 'web')
                ? (_openBlock$1(), _createElementBlock$1("em", _hoisted_50$1, "当前"))
                : _createCommentVNode$1("", true)
            ], 2),
            (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(castDevices.value, (device) => {
              return (_openBlock$1(), _createElementBlock$1("button", {
                key: device.udn || device.location,
                class: _normalizeClass$1(["mp-pop-cast", { on: isCurrentCast(device), off: device.online === false }]),
                disabled: castBusy.value,
                onClick: $event => (chooseDevice(device))
              }, [
                _cache[24] || (_cache[24] = _createElementVNode$1("i", { class: "mp-pop-radio" }, null, -1)),
                _createElementVNode$1("span", null, _toDisplayString$1(device.name || 'DLNA 设备'), 1),
                (isCurrentCast(device))
                  ? (_openBlock$1(), _createElementBlock$1("em", _hoisted_52$1, "当前"))
                  : _createCommentVNode$1("", true)
              ], 10, _hoisted_51$1))
            }), 128)),
            (!castDevices.value.length)
              ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_53$1, "未发现 DLNA 设备"))
              : _createCommentVNode$1("", true)
          ])
        ]))
      : _createCommentVNode$1("", true),
    (hint.value)
      ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_54$1, _toDisplayString$1(hint.value), 1))
      : _createCommentVNode$1("", true)
  ], 38))
}
}

};
const MiniBar = /*#__PURE__*/_export_sfc(_sfc_main$1, [['__scopeId',"data-v-6766df03"]]);

/**
 * 悬浮迷你条宿主：独立挂载到 body，插件弹窗关闭后仍保留。
 *
 * 通过 requested 记住「用户是否最小化过」：
 * 打开完整播放器/弹窗时暂时收起，离开后自动恢复。
 */
const {createApp} = await importShared('vue');

let hostEl = null;
let app = null;
let requested = false;
let suspendCount = 0;
let savedApi = null;
let savedPluginId = 'MusicPlayer';

function mountMiniBar() {
  if (hostEl) return
  hostEl = document.createElement('div');
  hostEl.id = 'mp-floating-mini';
  document.body.appendChild(hostEl);
  app = createApp(MiniBar, {
    api: savedApi,
    pluginId: savedPluginId,
    onExpand: () => {
      // 点封面/名称：直接进播放页
      requestNowPlaying();
      suspendFloatingLyrics();
      unmountMiniBar();
      location.hash = `#/plugin-app/${savedPluginId}/main`;
    },
    onDismiss: () => dismissMiniBar(),
  });
  app.mount(hostEl);
  miniBarVisible.value = true;
}

function unmountMiniBar() {
  miniBarVisible.value = false;
  if (!app) return
  try {
    app.unmount();
  } catch {
    /* 忽略 */
  }
  app = null;
  if (hostEl) {
    hostEl.remove();
    hostEl = null;
  }
}

/** 用户主动最小化：记住状态并显示悬浮条。 */
function showMiniBar(api, pluginId = 'MusicPlayer') {
  requested = true;
  if (api) savedApi = api;
  if (pluginId) savedPluginId = pluginId;
  mountMiniBar();
  // 进入插件页时悬浮歌词被临时收起，最小化回来必须恢复；
  // 弹窗模式下宿主可能只是隐藏组件（不触发卸载），所以不能只靠 resumeMiniBar
  resumeFloatingLyrics();
}

/** 插件界面打开时临时收起：用户已经回到完整界面，之前的「最小化」状态就此消费掉。 */
function suspendMiniBar() {
  requested = false;
  suspendCount += 1;
  unmountMiniBar();
  suspendFloatingLyrics();
}

/** 插件界面关闭后恢复悬浮条与悬浮歌词。 */
function resumeMiniBar() {
  if (suspendCount > 0) suspendCount -= 1;
  if (suspendCount > 0) return
  if (requested) mountMiniBar();
  resumeFloatingLyrics();
}

/** 迷你条上的 ✕：只收起迷你条，悬浮歌词保持自己的开关状态。 */
function dismissMiniBar() {
  requested = false;
  unmountMiniBar();
}

/** 悬浮歌词里的「迷你条」按钮：显示 / 隐藏迷你条。 */
registerMiniBarToggler(() => {
  if (miniBarVisible.value) {
    dismissMiniBar();
    return
  }
  requested = true;
  mountMiniBar();
});

const {createElementVNode:_createElementVNode,openBlock:_openBlock,createElementBlock:_createElementBlock,createCommentVNode:_createCommentVNode,renderList:_renderList,Fragment:_Fragment,toDisplayString:_toDisplayString,normalizeClass:_normalizeClass,vModelText:_vModelText,withKeys:_withKeys,withDirectives:_withDirectives,createBlock:_createBlock,unref:_unref,withModifiers:_withModifiers,createTextVNode:_createTextVNode,normalizeStyle:_normalizeStyle,vShow:_vShow,isMemoSame:_isMemoSame,withMemo:_withMemo,vModelCheckbox:_vModelCheckbox,vModelSelect:_vModelSelect} = await importShared('vue');


const _hoisted_1 = {
  key: 0,
  class: "mp-dlgbar"
};
const _hoisted_2 = { class: "mp-shell" };
const _hoisted_3 = { class: "mp-side" };
const _hoisted_4 = { class: "mp-side-nav" };
const _hoisted_5 = ["onClick"];
const _hoisted_6 = { class: "mp-nav-text" };
const _hoisted_7 = {
  key: 0,
  class: "mp-page-actions mp-side-actions"
};
const _hoisted_8 = { class: "mp-side-foot" };
const _hoisted_9 = { class: "mp-main" };
const _hoisted_10 = {
  key: 0,
  class: "mp-top"
};
const _hoisted_11 = { class: "mp-search" };
const _hoisted_12 = ["title"];
const _hoisted_13 = {
  key: 1,
  class: "mp-page-actions mp-top-actions"
};
const _hoisted_14 = { class: "mp-detail" };
const _hoisted_15 = { class: "mp-detail-cover" };
const _hoisted_16 = ["src"];
const _hoisted_17 = { class: "mp-detail-info" };
const _hoisted_18 = { class: "mp-detail-actions" };
const _hoisted_19 = { class: "mp-tracks" };
const _hoisted_20 = ["onClick"];
const _hoisted_21 = { class: "mp-track-no" };
const _hoisted_22 = { class: "mp-track-cover" };
const _hoisted_23 = ["src"];
const _hoisted_24 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_25 = { class: "mp-track-main" };
const _hoisted_26 = { class: "mp-track-quality" };
const _hoisted_27 = { class: "mp-track-time" };
const _hoisted_28 = { class: "mp-track-actions" };
const _hoisted_29 = ["onClick"];
const _hoisted_30 = ["onClick"];
const _hoisted_31 = { class: "mp-detail" };
const _hoisted_32 = { class: "mp-detail-cover" };
const _hoisted_33 = ["src"];
const _hoisted_34 = { class: "mp-detail-info" };
const _hoisted_35 = { class: "mp-detail-actions" };
const _hoisted_36 = ["disabled"];
const _hoisted_37 = ["disabled"];
const _hoisted_38 = {
  key: 0,
  class: "mp-loading"
};
const _hoisted_39 = {
  key: 1,
  class: "mp-tracks"
};
const _hoisted_40 = ["onClick"];
const _hoisted_41 = { class: "mp-track-no" };
const _hoisted_42 = { class: "mp-track-cover" };
const _hoisted_43 = ["src"];
const _hoisted_44 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_45 = { class: "mp-track-main" };
const _hoisted_46 = { class: "mp-track-quality netease" };
const _hoisted_47 = { class: "mp-track-time" };
const _hoisted_48 = { class: "mp-track-actions" };
const _hoisted_49 = ["onClick"];
const _hoisted_50 = ["onClick"];
const _hoisted_51 = ["onClick"];
const _hoisted_52 = ["onClick"];
const _hoisted_53 = {
  key: 2,
  class: "mp-empty"
};
const _hoisted_54 = { class: "mp-section-head" };
const _hoisted_55 = {
  key: 0,
  class: "mp-group"
};
const _hoisted_56 = { class: "mp-group-head" };
const _hoisted_57 = { class: "mp-tracks" };
const _hoisted_58 = ["onClick"];
const _hoisted_59 = { class: "mp-track-no" };
const _hoisted_60 = { class: "mp-track-cover" };
const _hoisted_61 = ["src"];
const _hoisted_62 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_63 = { class: "mp-track-main" };
const _hoisted_64 = { class: "mp-track-quality" };
const _hoisted_65 = { class: "mp-track-time" };
const _hoisted_66 = { class: "mp-track-actions" };
const _hoisted_67 = ["onClick"];
const _hoisted_68 = ["onClick"];
const _hoisted_69 = {
  key: 1,
  class: "mp-group"
};
const _hoisted_70 = { class: "mp-group-head" };
const _hoisted_71 = { class: "mp-folder-dirs" };
const _hoisted_72 = ["onClick"];
const _hoisted_73 = { class: "mp-folder-count" };
const _hoisted_74 = {
  key: 2,
  class: "mp-group"
};
const _hoisted_75 = { class: "mp-group-head" };
const _hoisted_76 = { class: "mp-album-strip" };
const _hoisted_77 = ["onClick"];
const _hoisted_78 = { class: "mp-album-cover" };
const _hoisted_79 = ["src"];
const _hoisted_80 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_81 = {
  key: 3,
  class: "mp-group"
};
const _hoisted_82 = { class: "mp-group-head" };
const _hoisted_83 = { class: "mp-tracks" };
const _hoisted_84 = ["onClick"];
const _hoisted_85 = { class: "mp-track-no" };
const _hoisted_86 = { class: "mp-track-cover" };
const _hoisted_87 = ["src"];
const _hoisted_88 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_89 = { class: "mp-track-main" };
const _hoisted_90 = { class: "mp-track-quality netease" };
const _hoisted_91 = { class: "mp-track-time" };
const _hoisted_92 = { class: "mp-track-actions" };
const _hoisted_93 = ["onClick"];
const _hoisted_94 = ["onClick"];
const _hoisted_95 = ["onClick"];
const _hoisted_96 = ["onClick"];
const _hoisted_97 = {
  key: 4,
  class: "mp-empty"
};
const _hoisted_98 = { class: "mp-local-head" };
const _hoisted_99 = { class: "mp-local-title" };
const _hoisted_100 = { class: "mp-local-modes" };
const _hoisted_101 = { class: "mp-folder-head" };
const _hoisted_102 = { class: "mp-folder-path" };
const _hoisted_103 = {
  key: 0,
  class: "mp-folder-dirs"
};
const _hoisted_104 = ["onClick"];
const _hoisted_105 = {
  key: 1,
  class: "mp-tracks"
};
const _hoisted_106 = ["onClick"];
const _hoisted_107 = { class: "mp-track-no" };
const _hoisted_108 = { class: "mp-track-cover" };
const _hoisted_109 = ["src"];
const _hoisted_110 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_111 = { class: "mp-track-main" };
const _hoisted_112 = { class: "mp-track-quality" };
const _hoisted_113 = { class: "mp-track-time" };
const _hoisted_114 = { class: "mp-track-actions" };
const _hoisted_115 = ["onClick"];
const _hoisted_116 = ["onClick"];
const _hoisted_117 = {
  key: 2,
  class: "mp-loading"
};
const _hoisted_118 = {
  key: 3,
  class: "mp-empty"
};
const _hoisted_119 = {
  key: 0,
  class: "mp-tracks"
};
const _hoisted_120 = ["onClick"];
const _hoisted_121 = { class: "mp-track-no" };
const _hoisted_122 = { class: "mp-track-cover" };
const _hoisted_123 = ["src"];
const _hoisted_124 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_125 = { class: "mp-track-main" };
const _hoisted_126 = { class: "mp-track-quality" };
const _hoisted_127 = { class: "mp-track-time" };
const _hoisted_128 = { class: "mp-track-actions" };
const _hoisted_129 = ["onClick"];
const _hoisted_130 = ["onClick"];
const _hoisted_131 = ["disabled"];
const _hoisted_132 = {
  key: 2,
  class: "mp-empty"
};
const _hoisted_133 = {
  key: 2,
  class: "mp-empty"
};
const _hoisted_134 = {
  key: 0,
  class: "mp-netease-login"
};
const _hoisted_135 = { class: "mp-login-tabs" };
const _hoisted_136 = {
  key: 0,
  class: "mp-login-qr"
};
const _hoisted_137 = { class: "mp-qr-box" };
const _hoisted_138 = ["src"];
const _hoisted_139 = {
  key: 1,
  class: "mp-qr-placeholder"
};
const _hoisted_140 = { class: "mp-qr-status" };
const _hoisted_141 = {
  key: 1,
  class: "mp-login-sms"
};
const _hoisted_142 = { class: "mp-sms-row" };
const _hoisted_143 = ["disabled"];
const _hoisted_144 = ["disabled"];
const _hoisted_145 = {
  key: 2,
  class: "mp-login-sms"
};
const _hoisted_146 = ["disabled"];
const _hoisted_147 = { class: "mp-netease-head" };
const _hoisted_148 = { class: "mp-netease-user" };
const _hoisted_149 = ["src"];
const _hoisted_150 = {
  key: 1,
  class: "mp-avatar-letter"
};
const _hoisted_151 = {
  key: 0,
  class: "mp-loading"
};
const _hoisted_152 = { class: "mp-group" };
const _hoisted_153 = { class: "mp-daily-covers" };
const _hoisted_154 = ["src"];
const _hoisted_155 = {
  key: 0,
  class: "mp-track-cover-ph"
};
const _hoisted_156 = { class: "mp-daily-info" };
const _hoisted_157 = { class: "mp-group" };
const _hoisted_158 = { class: "mp-group-head" };
const _hoisted_159 = { class: "mp-playlist-grid" };
const _hoisted_160 = ["onClick"];
const _hoisted_161 = { class: "mp-playlist-cover" };
const _hoisted_162 = ["src"];
const _hoisted_163 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_164 = {
  key: 0,
  class: "mp-empty small"
};
const _hoisted_165 = {
  key: 0,
  class: "mp-group"
};
const _hoisted_166 = { class: "mp-group-head" };
const _hoisted_167 = { class: "mp-tracks" };
const _hoisted_168 = ["onClick"];
const _hoisted_169 = { class: "mp-track-no" };
const _hoisted_170 = { class: "mp-track-cover" };
const _hoisted_171 = ["src"];
const _hoisted_172 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_173 = { class: "mp-track-main" };
const _hoisted_174 = { class: "mp-track-quality netease" };
const _hoisted_175 = { class: "mp-track-time" };
const _hoisted_176 = { class: "mp-track-actions" };
const _hoisted_177 = ["onClick"];
const _hoisted_178 = ["onClick"];
const _hoisted_179 = ["onClick"];
const _hoisted_180 = ["onClick"];
const _hoisted_181 = {
  key: 1,
  class: "mp-empty"
};
const _hoisted_182 = { class: "mp-section-head" };
const _hoisted_183 = {
  key: 0,
  class: "mp-tracks"
};
const _hoisted_184 = ["onClick"];
const _hoisted_185 = { class: "mp-track-no" };
const _hoisted_186 = { class: "mp-track-cover" };
const _hoisted_187 = ["src"];
const _hoisted_188 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_189 = { class: "mp-track-main" };
const _hoisted_190 = { class: "mp-track-quality" };
const _hoisted_191 = { class: "mp-track-time" };
const _hoisted_192 = { class: "mp-track-actions" };
const _hoisted_193 = ["onClick"];
const _hoisted_194 = ["onClick"];
const _hoisted_195 = {
  key: 1,
  class: "mp-loading"
};
const _hoisted_196 = {
  key: 2,
  class: "mp-empty"
};
const _hoisted_197 = { class: "mp-section-head" };
const _hoisted_198 = { class: "mp-artists" };
const _hoisted_199 = ["onClick"];
const _hoisted_200 = { class: "mp-avatar" };
const _hoisted_201 = ["src", "onError"];
const _hoisted_202 = {
  key: 1,
  class: "mp-avatar-letter"
};
const _hoisted_203 = { class: "mp-artist-name" };
const _hoisted_204 = { class: "mp-artist-sub" };
const _hoisted_205 = {
  key: 0,
  class: "mp-empty"
};
const _hoisted_206 = ["src"];
const _hoisted_207 = { class: "mp-hero-info" };
const _hoisted_208 = { class: "mp-section-head" };
const _hoisted_209 = { class: "mp-grid" };
const _hoisted_210 = ["onClick"];
const _hoisted_211 = { class: "mp-cover" };
const _hoisted_212 = ["src"];
const _hoisted_213 = { class: "mp-badge" };
const _hoisted_214 = ["onClick"];
const _hoisted_215 = { class: "mp-card-title" };
const _hoisted_216 = { class: "mp-card-sub" };
const _hoisted_217 = {
  key: 2,
  class: "mp-empty"
};
const _hoisted_218 = {
  key: 9,
  class: "mp-loading"
};
const _hoisted_219 = { class: "mp-mini-cover" };
const _hoisted_220 = ["src"];
const _hoisted_221 = { class: "mp-mini-meta" };
const _hoisted_222 = { class: "mp-mini-title" };
const _hoisted_223 = { class: "mp-marquee" };
const _hoisted_224 = {
  key: 0,
  class: "mp-title-zh"
};
const _hoisted_225 = { class: "mp-player-center" };
const _hoisted_226 = { class: "mp-controls" };
const _hoisted_227 = ["title"];
const _hoisted_228 = {
  key: 0,
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_229 = {
  key: 1,
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_230 = ["disabled"];
const _hoisted_231 = { class: "mp-bar-row" };
const _hoisted_232 = { class: "mp-progress" };
const _hoisted_233 = { class: "mp-player-right" };
const _hoisted_234 = ["title"];
const _hoisted_235 = {
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_236 = ["d"];
const _hoisted_237 = { class: "mp-bar-cast" };
const _hoisted_238 = { class: "mp-cast-panel-head" };
const _hoisted_239 = ["disabled"];
const _hoisted_240 = { key: 0 };
const _hoisted_241 = ["onClick"];
const _hoisted_242 = ["onClick"];
const _hoisted_243 = {
  key: 0,
  class: "mp-cast-empty"
};
const _hoisted_244 = ["title"];
const _hoisted_245 = {
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_246 = {
  key: 0,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z"
};
const _hoisted_247 = {
  key: 1,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z"
};
const _hoisted_248 = {
  key: 2,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 3.2v2.1a6.9 6.9 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"
};
const _hoisted_249 = ["title"];
const _hoisted_250 = {
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_251 = {
  key: 0,
  d: "M4 9v6h4l5 4V5L8 9H4z"
};
const _hoisted_252 = {
  key: 1,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z"
};
const _hoisted_253 = { class: "mp-vol-pct" };
const _hoisted_254 = ["disabled", "title"];
const _hoisted_255 = { class: "mp-quality-text" };
const _hoisted_256 = {
  key: 1,
  class: "mp-quality"
};
const _hoisted_257 = ["title"];
const _hoisted_258 = {
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_259 = ["d"];
const _hoisted_260 = { class: "mp-np-head" };
const _hoisted_261 = { class: "mp-np-body" };
const _hoisted_262 = {
  key: 0,
  class: "mp-stage-art"
};
const _hoisted_263 = ["src"];
const _hoisted_264 = { class: "mp-vinyl-label" };
const _hoisted_265 = ["src"];
const _hoisted_266 = { class: "mp-np-side" };
const _hoisted_267 = { class: "mp-np-titlebar" };
const _hoisted_268 = { class: "mp-np-titles" };
const _hoisted_269 = { class: "mp-np-title" };
const _hoisted_270 = { class: "mp-marquee" };
const _hoisted_271 = {
  key: 0,
  class: "mp-title-zh"
};
const _hoisted_272 = { class: "mp-np-sub" };
const _hoisted_273 = {
  key: 0,
  class: "mp-np-meta"
};
const _hoisted_274 = {
  key: 2,
  class: "mp-lyric-source"
};
const _hoisted_275 = { class: "mp-lyric-text" };
const _hoisted_276 = {
  key: 0,
  class: "mp-lyric-trans"
};
const _hoisted_277 = {
  key: 1,
  class: "mp-lyric-empty"
};
const _hoisted_278 = { class: "mp-np-controls" };
const _hoisted_279 = { class: "mp-np-progress-row" };
const _hoisted_280 = { class: "mp-progress" };
const _hoisted_281 = ["title"];
const _hoisted_282 = {
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_283 = ["d"];
const _hoisted_284 = { class: "mp-controls big" };
const _hoisted_285 = { class: "mp-ctrl-left" };
const _hoisted_286 = ["disabled", "title"];
const _hoisted_287 = { class: "mp-quality-text" };
const _hoisted_288 = { class: "mp-lyric-capsule" };
const _hoisted_289 = {
  key: 0,
  class: "mp-lyric-pop"
};
const _hoisted_290 = { class: "mp-lyric-toggle-row" };
const _hoisted_291 = { class: "mp-lyric-pop-row" };
const _hoisted_292 = { class: "mp-lyric-swatches" };
const _hoisted_293 = ["onClick"];
const _hoisted_294 = { class: "mp-lyric-pop-row" };
const _hoisted_295 = { class: "mp-lyric-swatches" };
const _hoisted_296 = ["onClick"];
const _hoisted_297 = {
  key: 0,
  class: "mp-lyric-pop-row"
};
const _hoisted_298 = { class: "mp-lyric-source-seg" };
const _hoisted_299 = { class: "mp-lyric-pop-row" };
const _hoisted_300 = { class: "mp-lyric-sync-seg" };
const _hoisted_301 = {
  key: 1,
  class: "mp-lyric-pop-row"
};
const _hoisted_302 = { class: "mp-cast-row" };
const _hoisted_303 = ["title"];
const _hoisted_304 = {
  key: 0,
  class: "mp-cast-panel"
};
const _hoisted_305 = { class: "mp-cast-panel-head" };
const _hoisted_306 = ["disabled"];
const _hoisted_307 = { key: 0 };
const _hoisted_308 = ["onClick"];
const _hoisted_309 = ["onClick"];
const _hoisted_310 = {
  key: 0,
  class: "mp-cast-hint"
};
const _hoisted_311 = {
  key: 1,
  class: "mp-cast-empty"
};
const _hoisted_312 = { class: "mp-style-tools" };
const _hoisted_313 = { class: "mp-ctrl-center" };
const _hoisted_314 = ["title"];
const _hoisted_315 = {
  key: 0,
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_316 = {
  key: 1,
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_317 = ["disabled"];
const _hoisted_318 = { class: "mp-ctrl-right" };
const _hoisted_319 = ["title"];
const _hoisted_320 = {
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_321 = ["d"];
const _hoisted_322 = ["title"];
const _hoisted_323 = {
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_324 = {
  key: 0,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z"
};
const _hoisted_325 = {
  key: 1,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z"
};
const _hoisted_326 = {
  key: 2,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 3.2v2.1a6.9 6.9 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"
};
const _hoisted_327 = ["title"];
const _hoisted_328 = {
  class: "mp-svg",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_329 = {
  key: 0,
  d: "M4 9v6h4l5 4V5L8 9H4z"
};
const _hoisted_330 = {
  key: 1,
  d: "M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z"
};
const _hoisted_331 = { class: "mp-vol-pct" };
const _hoisted_332 = {
  key: 1,
  class: "mp-cover-picker"
};
const _hoisted_333 = { class: "mp-cover-picker-head" };
const _hoisted_334 = { class: "mp-writeback" };
const _hoisted_335 = { class: "mp-cover-search" };
const _hoisted_336 = { class: "mp-match-list" };
const _hoisted_337 = ["src"];
const _hoisted_338 = {
  key: 1,
  class: "mp-match-cover mp-match-cover-ph"
};
const _hoisted_339 = { class: "mp-match-info" };
const _hoisted_340 = {
  key: 0,
  class: "mp-title-zh"
};
const _hoisted_341 = { class: "mp-match-badge" };
const _hoisted_342 = { class: "mp-match-actions" };
const _hoisted_343 = ["onClick"];
const _hoisted_344 = ["onClick"];
const _hoisted_345 = {
  key: 0,
  class: "mp-empty small"
};
const _hoisted_346 = {
  key: 1,
  class: "mp-empty small"
};
const _hoisted_347 = {
  key: 2,
  class: "mp-preview"
};
const _hoisted_348 = { class: "mp-preview-head" };
const _hoisted_349 = {
  key: 0,
  class: "mp-title-zh"
};
const _hoisted_350 = { class: "mp-preview-source" };
const _hoisted_351 = ["disabled"];
const _hoisted_352 = { class: "mp-preview-body" };
const _hoisted_353 = {
  key: 0,
  class: "mp-empty small"
};
const _hoisted_354 = { key: 0 };
const _hoisted_355 = {
  key: 0,
  class: "mp-empty small"
};
const _hoisted_356 = ["disabled", "onClick"];
const _hoisted_357 = { key: 0 };
const _hoisted_358 = {
  key: 3,
  class: "mp-playlist-picker"
};
const _hoisted_359 = { class: "mp-cover-picker-head" };
const _hoisted_360 = { class: "mp-playlist-picker-track" };
const _hoisted_361 = { class: "mp-playlist-picker-list" };
const _hoisted_362 = ["disabled", "onClick"];
const _hoisted_363 = ["src"];
const _hoisted_364 = { class: "mp-playlist-picker-name" };
const _hoisted_365 = {
  key: 0,
  class: "mp-empty small"
};
const _hoisted_366 = { class: "mp-queue-list" };
const _hoisted_367 = ["onClick", "onKeydown", "onDragstart", "onDragover", "onDrop"];
const _hoisted_368 = { class: "mp-track-no" };
const _hoisted_369 = { class: "mp-track-cover" };
const _hoisted_370 = ["src"];
const _hoisted_371 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_372 = { class: "mp-track-main" };
const _hoisted_373 = { class: "mp-track-time" };
const _hoisted_374 = ["onClick"];
const _hoisted_375 = { class: "mp-queue-move" };
const _hoisted_376 = ["onClick"];
const _hoisted_377 = ["onClick"];
const _hoisted_378 = ["onClick"];
const _hoisted_379 = {
  key: 0,
  class: "mp-empty small"
};
const _hoisted_380 = { class: "mp-detail-card" };
const _hoisted_381 = { class: "mp-detail-head" };
const _hoisted_382 = { class: "mp-detail-grid" };
const _hoisted_383 = {
  key: 0,
  class: "mp-loading"
};
const _hoisted_384 = {
  key: 1,
  class: "mp-empty small"
};
const _hoisted_385 = {
  key: 0,
  class: "mp-cast-info-sub"
};
const _hoisted_386 = { class: "mp-cast-info-section" };
const _hoisted_387 = {
  key: 0,
  class: "mp-cast-formats"
};
const _hoisted_388 = {
  key: 1,
  class: "mp-cast-info-empty"
};
const _hoisted_389 = {
  key: 2,
  class: "mp-cast-info-note"
};
const _hoisted_390 = { class: "mp-cast-info-section" };
const _hoisted_391 = { key: 0 };
const _hoisted_392 = {
  key: 1,
  class: "mp-cast-info-empty"
};
const _hoisted_393 = { class: "mp-detail-card" };
const _hoisted_394 = { class: "mp-detail-head" };
const _hoisted_395 = { class: "mp-detail-grid" };
const _hoisted_396 = { class: "mp-eq-card" };
const _hoisted_397 = { class: "mp-detail-head" };
const _hoisted_398 = { class: "mp-eq-presets" };
const _hoisted_399 = ["onClick"];
const _hoisted_400 = {
  key: 0,
  class: "mp-eq-empty"
};
const _hoisted_401 = { class: "mp-eq-row" };
const _hoisted_402 = { class: "mp-eq-counts" };
const _hoisted_403 = ["onClick"];
const _hoisted_404 = { class: "mp-eq-bands" };
const _hoisted_405 = { class: "mp-eq-db" };
const _hoisted_406 = { class: "mp-eq-slider" };
const _hoisted_407 = ["value", "onInput"];
const _hoisted_408 = { class: "mp-eq-freq" };
const _hoisted_409 = { class: "mp-eq-auto" };
const _hoisted_410 = {
  key: 0,
  class: "mp-eq-auto-hint"
};
const _hoisted_411 = {
  key: 1,
  class: "mp-eq-auto-hint"
};
const _hoisted_412 = { class: "mp-eq-foot" };
const _hoisted_413 = ["disabled"];
const _hoisted_414 = ["disabled"];
const _hoisted_415 = ["disabled"];
const _hoisted_416 = { class: "mp-insert-card" };
const _hoisted_417 = { class: "mp-detail-head" };
const _hoisted_418 = { class: "mp-insert-search" };
const _hoisted_419 = { class: "mp-insert-list" };
const _hoisted_420 = ["onClick"];
const _hoisted_421 = { class: "mp-track-cover" };
const _hoisted_422 = ["src"];
const _hoisted_423 = {
  key: 1,
  class: "mp-track-cover-ph"
};
const _hoisted_424 = { class: "mp-track-main" };
const _hoisted_425 = {
  key: 0,
  class: "mp-empty small"
};
const _hoisted_426 = {
  key: 1,
  class: "mp-empty small"
};
const _hoisted_427 = {
  key: 2,
  class: "mp-empty small"
};

const {computed,inject,markRaw,nextTick,onBeforeUnmount,onMounted,ref,shallowRef,watch,watchEffect} = await importShared('vue');

const LOCAL_MODE_KEY = 'mp_local_mode';
const LOCAL_PAGE_SIZE = 300;
// '' 表示还没选过显示方式：不展示任何列表，等用户点上方按钮
const NP_COMPACT_KEY = 'mp_np_compact';
const LYRIC_SOURCE_KEY = 'mp_lyric_source';
const LYRIC_OVERLAY_KEY = 'mp_lyric_overlay';
const CAST_HOLD_MAX_MS = 5000;
// 轻量整行歌词：{ startTime, endTime, text, translated }，单位毫秒
const MATCH_SOURCE_KEY = 'mp_match_source';
const NETEASE_LIKED_KEY = 'mp_netease_liked_ids';
// 频谱统一锁 30fps：正好是 60Hz 的 1/2，节奏均匀；高刷屏也不会白耗 CPU
const ANALYZER_BANDS = 60;

const _sfc_main = {
  __name: 'MusicLibrary',
  props: {
  // 原生容器可能不注入 axios 实例，客户端会自动回落到桥接请求
  api: { type: Object, default: null },
  // MoviePilot App 注入的插件 SDK（含 native.audio 能力）
  hostSdk: { type: Object, default: null },
  mode: { type: String, default: 'page' },
  pluginId: { type: String, default: 'MusicPlayer' },
},
  emits: ['close'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;

const navs = [
  { key: 'discover', label: '发现' },
  { key: 'albums', label: '专辑' },
  { key: 'folders', label: '本地' },
  { key: 'netease', label: '网易云' },
  { key: 'liked', label: '收藏' },
  { key: 'artists', label: '艺人' },
  { key: 'settings', label: '设置' },
];

const view = ref('discover');
const folder = ref({ path: '', parent: '', roots: [], dirs: [], tracks: [] });
const folderLoading = ref(false);
const localMode = ref(loadLocalMode());
const localTracks = ref([]);
const localTotal = ref(0);
const localLoading = ref(false);
const loading = ref(false);
const albums = ref([]);
const total = ref(0);
const artists = ref([]);
const likedTracks = ref([]);
const likedLoading = ref(false);
const searchResults = ref([]);
const searchText = ref('');
const albumDetail = ref(null);
const stats = ref(null);
const scanInfo = ref(null);
const liked = ref(loadLiked());
const npOpen = ref(false);
const npCompact = ref(loadSideCollapsed(NP_COMPACT_KEY));
const queueOpen = ref(false);
const SIDE_COLLAPSE_KEY = props.mode === 'dialog' ? 'mp_dialog_bar_extras_collapsed' : 'mp_bar_extras_collapsed';
const sideCollapsed = ref(loadSideCollapsed(SIDE_COLLAPSE_KEY));
const effect = ref('vinyl');
const vuStyle = ref('bar');
const spectrumMode = ref('1/6');
const stylePanelOpen = ref(false);
const lyricStyle = ref({ fontSize: 22, color: '#ffffff', translationSize: 15, translationColor: '#b9b4c7' });
const lyricSourceMode = ref(loadLyricSourceMode());
const lyricSource = ref('');
const lyricsOpen = ref(true);
const lyricPanelOpen = ref(false);
// 预设颜色：安卓 WebView 里 <input type="color"> 常常点不开，给一组色块兜底
const LYRIC_COLOR_PRESETS = ['#ffffff', '#f2f2f7', '#ffe9a8', '#a5f3fc', '#f9a8d4', '#c4b5fd', '#86efac'];
// 悬浮歌词浮层：宿主实现了浮层 API 才显示开关，偏好存本地
const lyricOverlayEnabled = ref(localStorage.getItem(LYRIC_OVERLAY_KEY) === '1');
const lyricOverlaySupported = ref(false);
// DLNA 投送
const castOutput = ref('web');
const castDevice = ref(null);
const castDevices = ref([]);
const castPanelOpen = ref(false);
const barCastOpen = ref(false);
const castScanning = ref(false);
const castBusy = ref(false);
const castCodec = ref('direct');
const castBitrate = ref(0);
const castInfoOpen = ref(false);
const castInfoDevice = ref(null);
const castInfo = ref(null);
const castInfoLoading = ref(false);
const castInfoError = ref('');
const playbackInfo = ref(null);
let playbackInfoSeq = 0;
let castVolumeTimer = null;
let savedWebVolume = volume.value;
let volumeTouchedAt = 0;
let preMuteVolume = 0.5;
let castProgressAt = 0;
// 投送恢复播放/跳转后设备要缓冲：在设备真正出声前把时间轴钉住，避免频谱比声音先走
let castHoldFrom = -1;
let castHoldAt = 0;
let castHoldPollTimer = null;
let castPollInflight = false;
const lyricLines = shallowRef([]);
const lyricClock = ref(0);
// 用户同步微调（毫秒，正数=歌词提前）；网页与投送分开存，投送设备回报位置普遍偏慢
const lyricOffsetMs = ref(0);
const castLyricOffsetMs = ref(1000);
const activeLyricOffset = computed(() =>
  castOutput.value === 'device' ? castLyricOffsetMs.value : lyricOffsetMs.value,
);
// 原始歌词文本：调整同步后直接在本地重解析，不用重新请求歌词接口
const lyricRawText = ref('');
const lyricRawTranslated = ref('');
let lyricOffsetTimer = null;
const contentRef = ref(null);
const fxCanvas = ref(null);
const toastText = ref('');
const coverVersion = ref(0);
const coverPickerOpen = ref(false);
const coverQuery = ref('');
const coverCandidates = ref([]);
const coverSearching = ref(false);
const matchSource = ref(loadMatchSource());
const matchTrack = ref(null);
const matchOrigin = ref('player');
const writeBackEnabled = ref(true);
const previewOpen = ref(false);
const previewItem = ref(null);
const previewData = ref(null);
const previewLoading = ref(false);
const hostToast = inject('moviepilot:toast', null);
const volOpen = ref(false);
const volTrack = ref(null);
const volOpenNp = ref(false);
const volTrackNp = ref(null);
const rootRef = ref(null);
const fxMenuOpen = ref(false);
const trackMenuOpen = ref(false);
const trackMenuTrack = ref(null);
const trackMenuOrigin = ref('list');
const trackMenuPos = ref({ x: 0, y: 0 });
const trackMenuRef = ref(null);
const trackMenuReady = ref(false);
const trackDetailOpen = ref(false);
/* ---- 调音（均衡器）：只影响网页播放，预设存插件后端 ---- */
const eqOpen = ref(false);
const eqPresets = ref([]);
const eqActiveId = ref('');
const eqName = ref('');
const eqEnabled = ref(false);
const eqBands = ref(DEFAULT_BANDS);
const eqGains = ref(flatGains(DEFAULT_BANDS));
const eqPreamp = ref(0);
const eqAuto = ref(true);
const eqAutoCompensation = computed(() => {
  if (!eqAuto.value) return 0
  const maxBoost = Math.max(0, ...eqGains.value.map((value) => Number(value) || 0));
  // 和 equalizer.js 保持一致：提升量之外再多留 1.5dB 余量给瞬态峰值
  return maxBoost > 0 ? -(maxBoost + 1.5) : 0
});
const eqBusy = ref(false);
const eqBandLayout = computed(() =>
  bandLayout(eqBands.value).map((band) => ({
    ...band,
    label: band.freq >= 1000
      ? `${(band.freq / 1000).toFixed(band.freq % 1000 ? 1 : 0)}k`
      : String(band.freq),
  })),
);
const insertOpen = ref(false);
const insertQuery = ref('');
const insertResults = ref([]);
const insertLoading = ref(false);
const lyricTime = ref(0);
let lyricTimer = null;
let lyricTick = 0;
// 最近一次手动拖动进度条的时间：允许这段时间内歌词时间自由回退
let lyricSeekAt = 0;

/* ------------------------------------------------------------------ 网易云在线 */
const netease = ref({ logged_in: false, profile: {}, quality: 'exhigh', quality_options: [] });
const neteaseLoading = ref(false);
const neteaseDaily = ref([]);
const neteasePlaylists = ref([]);
const neteaseLikedTracks = ref([]);
// 网易云红心 id 缓存到本地：组件重建（最小化回来、切屏回来）时先按缓存显示，
// 否则会先闪成「未收藏」，等接口返回再变回红心
function loadNeteaseLikedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(NETEASE_LIKED_KEY) || '[]');
    return Array.isArray(raw) ? raw.map((id) => String(id)) : []
  } catch {
    return []
  }
}
const neteaseLikedIds = ref(loadNeteaseLikedIds());
watch(neteaseLikedIds, (ids) => {
  try {
    localStorage.setItem(NETEASE_LIKED_KEY, JSON.stringify(ids));
  } catch {
    /* 忽略 */
  }
}, { deep: true });
const neteaseDetail = ref(null);
const neteaseDetailLoading = ref(false);
const neteaseSearchResults = ref([]);
const neteaseAlbumResults = ref([]);
const folderResults = ref([]);
const neteaseSearching = ref(false);
// 登录
const neteaseLoginOpen = ref(false);
const neteaseLoginTab = ref('qr');
const neteaseQr = ref(null);
const neteaseQrStatus = ref('');
const neteaseQrLoading = ref(false);
let neteaseQrTimer = null;
const neteaseSms = ref({ phone: '', captcha: '', sending: false, verifying: false, countdown: 0 });
let neteaseSmsTimer = null;
const neteaseCookieLogin = ref({ cookie: '', busy: false });
// 音质切换与歌单收藏
const qualityBusy = ref(false);
const qualityMenuOpen = ref(false);
const qualityMenuPos = ref({ left: 0, bottom: 0 });
const qualityMenuStyle = computed(() => ({
  left: `${qualityMenuPos.value.left}px`,
  bottom: `${qualityMenuPos.value.bottom}px`,
}));
const playlistPickerOpen = ref(false);
const playlistPickerTrack = ref(null);
const playlistPickerBusy = ref(false);

function isNeteaseTrack(track) {
  return String(track?.source || '') === 'netease' || String(track?.id || '').startsWith('netease:')
}

// 二维码优先用后端生成的 SVG，缺 qrcode 依赖时回退到在线二维码服务
const qrImageUrl = computed(() => {
  const svg = neteaseQr.value?.svg;
  if (svg) return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  const url = neteaseQr.value?.url;
  if (!url) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(url)}`
});

const neteaseQualityLabel = computed(() => {
  const level = netease.value.quality;
  const hit = (netease.value.quality_options || []).find((item) => item.value === level);
  return hit ? hit.label : '极高'
});

const NET_QUALITY_SHORT = { standard: '128', higher: '192', exhigh: '320', lossless: 'SQ', hires: 'HR' };
const neteaseQualityShort = computed(() => NET_QUALITY_SHORT[netease.value.quality] || 'HQ');

/** 底部音质图标：点击向上弹出音质选择框。 */
function openQualityMenu(event) {
  if (!isNeteaseTrack(current.value)) {
    toast('当前不是网易云在线歌曲');
    return
  }
  if (qualityMenuOpen.value) {
    qualityMenuOpen.value = false;
    return
  }
  const rect = event?.currentTarget?.getBoundingClientRect?.();
  const rootRect = rootRef.value?.getBoundingClientRect?.();
  const width = 172;
  if (rect && rootRect) {
    const left = Math.min(
      Math.max(8, rect.left - rootRect.left + rect.width / 2 - width / 2),
      Math.max(8, rootRect.width - width - 8),
    );
    qualityMenuPos.value = { left, bottom: Math.max(8, rootRect.bottom - rect.top + 10) };
  } else {
    qualityMenuPos.value = { left: 12, bottom: 80 };
  }
  qualityMenuOpen.value = true;
}

async function chooseNeteaseQuality(level) {
  qualityMenuOpen.value = false;
  await switchNeteaseQuality(level);
}

const neteaseLoggedIn = computed(() => !!netease.value.logged_in);

/** 界面用播放状态：投送时以设备真实状态为准，避免本地音频 pause 事件导致图标错误。 */
const activePlaying = computed(() => (castOutput.value === 'device' ? isCastPlaying() : playing.value));
// 投送到 DLNA 设备：本地没有音频可解码，可视化只保留黑胶与简约两种
const castingOutput = computed(() => castOutput.value === 'device');
// 是否运行在 MoviePilot App 容器里（音频由原生解码）
const hostNative = ref(false);
// 频谱/VU 需要音频数据：投送时没有；App 里只有拿到原生频谱（2.0.7+）才可用
// 频谱/VU 需要音频数据：投送时没有；App 里只有宿主支持原生频谱（2.0.7+）才可用。
// 支持但尚未激活（如未授予麦克风权限）时仍显示入口，点击时再申请权限。
const spectrumUnavailable = computed(
  () => castingOutput.value || (hostNative.value && !supportsNativeSpectrum()),
);


/** 底部播放条副标题：网易云在线歌曲明确标出来源。 */
const barSubtitle = computed(() => {
  const track = current.value;
  if (!track) return '选择一张专辑开始'
  const base = track.artist || track.album || '';
  return isNeteaseTrack(track) ? `网易云 · ${base}` : base
});

function coverSrc(item) {
  if (!item?.cover_url) return ''
  const base = client.assetUrl(item.cover_url);
  if (!coverVersion.value) return base
  return `${base}${base.includes('?') ? '&' : '?'}v=${coverVersion.value}`
}

/** 列表/播放页统一显示「原曲名 · 中文译名」。 */
function displayTitle(track) {
  if (!track) return ''
  const name = String(track.title || '');
  const zh = String(track.title_zh || '').trim();
  return zh && zh !== name.trim() ? `${name} · ${zh}` : name
}

/** 艺人头像：优先在线刮削结果，取不到时退回专辑封面。 */
function artistAvatarSrc(artist) {
  const url = artist?.avatar_url || artist?.cover_url;
  return url ? client.assetUrl(url) : ''
}

function onArtistAvatarError(event, artist) {
  const img = event.target;
  const fallback = artist?.cover_url ? client.assetUrl(artist.cover_url) : '';
  if (fallback && !img.dataset.fallback) {
    img.dataset.fallback = '1';
    img.src = fallback;
    return
  }
  img.style.display = 'none';
}

const hasMore = computed(() => albums.value.length < total.value);
const isLiked = computed(() => {
  const track = current.value;
  if (!track) return false
  if (isNeteaseTrack(track)) return neteaseLikedIds.value.includes(String(track.source_id || ''))
  return liked.value.includes(track.id)
});
computed(() => (duration.value ? Math.min(100, (progress.value / duration.value) * 100) : 0));
// 进度条拖拽状态：拖动时先用预览值显示，松手才真正 seek
const seekDragging = ref(false);
const seekPreview = ref(0);
// 投送时设备每 4 秒才回报一次进度，用采样时间外推成平滑进度，避免进度条一跳 2 秒
const castTick = ref(0);
const displayProgress = computed(() => {
  if (castOutput.value !== 'device' || !isCastPlaying()) return progress.value
  const extra = !castHolding() ? Math.max(0, (castTick.value - castProgressAt) / 1000) : 0;
  const total = Number(duration.value) || 0;
  const value = progress.value + extra;
  return total > 0 ? Math.min(total, value) : value
});
const displayProgressPct = computed(() => {
  const total = Number(duration.value) || 0;
  if (seekDragging.value) {
    return total ? Math.min(100, Math.max(0, (seekPreview.value / total) * 100)) : 0
  }
  return duration.value ? Math.min(100, Math.max(0, (displayProgress.value / duration.value) * 100)) : 0
});
// 已缓冲进度：只画到已下载位置，颜色比播放进度淡
const bufferedPct = computed(() => {
  const total = Number(duration.value) || 0;
  if (!total) return 0
  return Math.min(100, Math.max(displayProgressPct.value, (Number(buffered.value) / total) * 100))
});
const volumePct = computed(() => volume.value * 100);
const statusText = computed(() => {
  if (!stats.value) return '连接中…'
  const total = Number(stats.value.stats?.tracks) || 0;
  return total > 0 ? `本地 ${total}` : '曲库为空'
});
const heroStyle = computed(() => {
  const album = albums.value[0];
  const url = coverSrc(album);
  if (!url) return {}
  return { backgroundImage: `linear-gradient(90deg, rgba(8,9,14,.94) 8%, rgba(8,9,14,.55) 55%, rgba(8,9,14,.2)), url("${url}")` }
});
const npStyle = computed(() => {
  const url = coverSrc(current.value);
  return url ? { backgroundImage: `url("${url}")` } : {}
});
const amllStyle = computed(() => ({
  '--mp-lyric-font-size': `${lyricStyle.value.fontSize}px`,
  '--mp-lyric-color': lyricStyle.value.color,
  '--mp-lyric-translation-size': `${lyricStyle.value.translationSize}px`,
  '--mp-lyric-translation-color': lyricStyle.value.translationColor,
}));
const npMeta = computed(() => {
  const track = current.value;
  if (!track) return []
  if (isNeteaseTrack(track)) {
    const items = [];
    if (track.album) items.push(track.album);
    if (track.duration) items.push(fmt(track.duration));
    return items
  }
  const items = [];
  if (track.codec) items.push(`${String(track.codec).toUpperCase()}${track.lossless ? ' · 无损' : ''}`);
  if (track.bit_depth) items.push(`${track.bit_depth}bit`);
  if (track.sample_rate) items.push(`${(track.sample_rate / 1000).toFixed(1).replace(/\.0$/, '')}kHz`);
  if (track.channels > 0) items.push(`${track.channels}声道`);
  if (track.bitrate) items.push(`${Math.round(track.bitrate / 1000)}kbps`);
  if (track.size) {
    items.push(track.size >= 1073741824 ? `${(track.size / 1073741824).toFixed(1)}GB` : `${(track.size / 1048576).toFixed(1)}MB`);
  }
  if (track.duration) items.push(fmt(track.duration));
  return items
});
// 网易云各档位对应的实际编码：标准/较高/极高低为 MP3，无损/Hi-Res 为 FLAC
const NET_CODEC = { standard: 'MP3', higher: 'MP3', exhigh: 'MP3', lossless: 'FLAC', hires: 'FLAC' };
const NET_LEVEL_RANK = { standard: 0, higher: 1, exhigh: 2, lossless: 3, hires: 4 };
// 这首歌实际会请求到的音质：stream_url 里的 level 是创建时按账号设置写入的，
// 再和歌曲本身可用的最高档取较小值，组件重建后不依赖账号状态是否已拉回
const neteaseStreamLevel = computed(() => {
  const track = current.value;
  if (!track) return ''
  const match = String(track.stream_url || '').match(/[?&]level=([a-z]+)/i);
  const requested = (match && match[1]) || '';
  const available = String(track.quality_level || track.max_level || '');
  const reqRank = NET_LEVEL_RANK[requested];
  const availRank = NET_LEVEL_RANK[available];
  if (reqRank !== undefined && availRank !== undefined) {
    return availRank < reqRank ? available : requested
  }
  return requested || available || netease.value.quality || ''
});
// 播放页来源标识：本地歌曲 / 在线网易云
const sourceBadge = computed(() => {
  if (!current.value) return ''
  return isNeteaseTrack(current.value) ? '在线网易云' : '本地'
});
const playbackBadge = computed(() => {
  const track = current.value;
  if (!track) return ''
  if (isNeteaseTrack(track)) {
    // 后端按设备上报的格式自动选：支持 FLAC 用无损，否则回落 320k MP3
    if (castOutput.value === 'device') {
      return castOnlineCodec.value === 'flac' ? '投送 · 直出 FLAC' : '投送 · 直出 MP3'
    }
    const codec = NET_CODEC[neteaseStreamLevel.value];
    return codec ? `直出 · ${codec}` : '直出'
  }
  if (castOutput.value === 'device') {
    const codec = String(castCodec.value || 'direct').toLowerCase();
    if (!codec || codec === 'direct') return '投送 · 直出'
    const bitrate = Number(castBitrate.value) || 0;
    return `投送 · 转码 ${codec.toUpperCase()}${bitrate ? ` ${bitrate}kbps` : ''}`
  }
  const info = playbackInfo.value;
  if (!info) return ''
  if (info.mode === 'direct') {
    const codec = String(info.codec || '').toUpperCase();
    return codec ? `直出 · ${codec}` : '直出'
  }
  const codec = String(info.codec || '').toUpperCase();
  const bitrate = Number(info.bitrate) || 0;
  return `转码${codec ? ` · ${codec}` : ''}${bitrate ? ` ${bitrate}kbps` : ''}`
});
const playbackTranscoding = computed(() => {
  if (!current.value) return false
  if (castOutput.value === 'device') {
    return String(castCodec.value || 'direct').toLowerCase() !== 'direct'
  }
  return playbackInfo.value?.mode === 'transcode'
});
// 黑胶唱臂随播放进度由外圈向内圈移动；暂停时不设置角度，交回 CSS 的抬起姿态
const tonearmStyle = computed(() => {
  if (!activePlaying.value) return {}
  const total = Number(duration.value) || 0;
  const ratio = total > 0 ? Math.max(0, Math.min(1, (Number(progress.value) || 0) / total)) : 0;
  return { transform: `rotate(${(-20 - 18 * ratio).toFixed(2)}deg)` }
});
// 单色 Material 图标路径，避免 emoji 自带彩色
const PLAY_MODE_PATHS = {
  list: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  single:
    'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-6V9h-1l-2 1v1h1.5v3H11v1h4v-1h-1.5z',
  shuffle:
    'M10.6 9.2 5.4 4 4 5.4l5.2 5.2 1.4-1.4zM14.5 4l2 2L4 18.6 5.4 20 17.9 7.5 20 9.5V4h-5.5zm.3 9.4-1.4 1.4 3.1 3.2L14.5 20H20v-5.5l-2 2-3.2-3.1z',
};
const playModePath = computed(() => PLAY_MODE_PATHS[playMode.value] || PLAY_MODE_PATHS.list);
const playModeTitle = computed(() => (playMode.value === 'single' ? '单曲循环' : playMode.value === 'shuffle' ? '随机播放' : '列表循环'));
const trackMenuStyle = computed(() => ({ left: `${trackMenuPos.value.x}px`, top: `${trackMenuPos.value.y}px` }));
const detailTrack = computed(() => trackMenuTrack.value || current.value);
const trackDetailItems = computed(() => {
  const t = detailTrack.value;
  if (!t) return []
  // 网易云在线歌曲没有本地文件参数，只展示来源与当前音质
  if (isNeteaseTrack(t)) {
    return [
      ['歌曲', displayTitle(t) || '—'],
      ['艺人', t.artist || '—'],
      ['专辑', t.album || '—'],
      ['来源', '网易云在线'],
      ['音质', `${neteaseQualityLabel.value}${neteaseQualityShort.value}`],
      ['时长', fmt(t.duration)],
    ]
  }
  const sizeText = !t.size
    ? '—'
    : t.size >= 1073741824
      ? `${(t.size / 1073741824).toFixed(1)}GB`
      : `${(t.size / 1048576).toFixed(1)}MB`;
  const items = [
    ['歌曲', displayTitle(t) || '—'],
    ['艺人', t.artist || '—'],
    ['专辑', t.album || '—'],
    ['年份', t.year || '—'],
    ['编码', t.codec ? `${String(t.codec).toUpperCase()}${t.lossless ? '（无损）' : ''}` : '—'],
    ['位深', t.bit_depth ? `${t.bit_depth}bit` : '—'],
    ['声道', t.channels > 0 ? `${t.channels}` : '—'],
    ['采样率', t.sample_rate ? `${(t.sample_rate / 1000).toFixed(1).replace(/\.0$/, '')}kHz` : '—'],
    ['码率', t.bitrate ? `${Math.round(t.bitrate / 1000)}kbps` : '—'],
    ['大小', sizeText],
    ['时长', fmt(t.duration)],
  ];
  if (t.match_source || t.match_source_label) {
    items.push(['匹配来源', t.match_source_label || matchSourceLabel(t.match_source)]);
  }
  if (t.path) items.push(['文件', t.path]);
  return items
});
const castLabel = computed(() => (castOutput.value === 'device' ? castDevice.value?.name || '投送设备' : '网页播放'));
computed(() => (castOutput.value === 'device' ? castDevice.value?.name || '设备' : '网页'));
const isMuted = computed(() => volume.value <= 0.001);
const volumeTitle = computed(() => (volume.value <= 0.001 ? '静音（0%）' : `音量 ${Math.round(volumePct.value)}%`));
const isDomainAccess = computed(() => !/^\d+\.\d+\.\d+\.\d+$/.test(String(location.hostname || '')));

/* ---- 投送缓冲：设备位置真正前进之前，频谱/歌词时间轴保持不动 ---- */

/** 投送恢复播放/seek 后的缓冲等待：设备位置真正前进之前，时间轴保持不动。 */
function castHolding() {
  if (castOutput.value !== 'device' || castHoldFrom < 0) return false
  if (!isCastPlaying() || Date.now() - castHoldAt > CAST_HOLD_MAX_MS) {
    clearCastHold();
    return false
  }
  return true
}

function clearCastHold() {
  castHoldFrom = -1;
  castHoldAt = 0;
  if (castHoldPollTimer) {
    clearTimeout(castHoldPollTimer);
    castHoldPollTimer = null;
  }
}

function beginCastResumeHold(position) {
  if (castOutput.value !== 'device') return
  castHoldFrom = Math.max(0, Number(position) || 0);
  castHoldAt = Date.now();
  scheduleCastHoldPoll();
}

/** 解冻：用设备回报的位置接上时间轴。 */
function endCastResumeHold(position) {
  clearCastHold();
  progress.value = Math.max(0, Number(position) || 0);
  castProgressAt = Date.now();
}

/** 缓冲期间加快轮询，设备一出声（位置开始前进）就解冻；不叠加多次请求。 */
function scheduleCastHoldPoll() {
  if (castHoldPollTimer) return
  castHoldPollTimer = setTimeout(() => {
    castHoldPollTimer = null;
    if (castHolding()) pollCastStatus();
  }, 700);
}

let vuLeft = 0;
let vuRight = 0;
let vuVelLeft = 0;
let vuVelRight = 0;
let vuAt = 0;
let rafId = 0;
let toastTimer = null;
let scanPollTimer = null;
let lastScanRunning = false;
let scanIdleTicks = 0;
// 上一轮扫描状态的指纹：没变化就不再替换 scanInfo，避免每 2.5 秒无谓地触发一轮重渲染
let lastScanSignature = '';

const scanText = computed(() => {
  const info = scanInfo.value;
  if (!info) return ''
  if (info.running) {
    const current = String(info.current || '').trim();
    const files = Number(info.files) || 0;
    const parts = [current || '扫描中'];
    if (files) parts.push(`${files} 个文件`);
    return parts.join(' · ')
  }
  const finished = Number(info.finished_at) || 0;
  // 完成提示保留 5 分钟，之后不再占位置
  if (finished && Date.now() / 1000 - finished < 300) {
    return String(info.message || '').trim()
  }
  return ''
});
const scanBusy = computed(() => !!scanInfo.value?.running);

/* ------------------------------------------------------------------ 数据加载 */
function loadLiked() {
  try {
    return JSON.parse(localStorage.getItem('mp_music_liked') || '[]')
  } catch {
    return []
  }
}

function lyricSourceLabel(value) {
  const map = {
    embedded: '内嵌歌词',
    sidecar: '本地歌词',
    local: '本地歌词',
    netease: '网易云音乐',
    qq: 'QQ 音乐',
    lrclib: 'LRCLIB',
    itunes: 'iTunes',
  };
  const key = String(value || '').toLowerCase();
  return map[key] || value || '未知来源'
}

function matchSourceLabel(value) {
  const map = { netease: '网易云', qq: 'QQ 音乐', itunes: 'iTunes' };
  return map[String(value || '').toLowerCase()] || '未知来源'
}

function loadMatchSource() {
  try {
    const value = localStorage.getItem(MATCH_SOURCE_KEY);
    return ['all', 'netease', 'qq', 'itunes'].includes(value) ? value : 'all'
  } catch {
    return 'all'
  }
}

function loadLyricSourceMode() {
  try {
    const value = localStorage.getItem(LYRIC_SOURCE_KEY);
    return ['auto', 'local', 'online'].includes(value) ? value : 'auto'
  } catch {
    return 'auto'
  }
}

async function setLyricSourceMode(mode) {
  if (!['auto', 'local', 'online'].includes(mode)) return
  lyricSourceMode.value = mode;
  try {
    localStorage.setItem(LYRIC_SOURCE_KEY, mode);
  } catch {
    /* 忽略 */
  }
  if (current.value) await loadLyrics(current.value);
}

watch(matchSource, (value) => {
  try {
    localStorage.setItem(MATCH_SOURCE_KEY, value);
  } catch {
    /* 忽略 */
  }
});

function loadLocalMode() {
  try {
    const value = localStorage.getItem(LOCAL_MODE_KEY);
    return value === 'flat' || value === 'folders' ? value : ''
  } catch {
    return ''
  }
}

function saveLiked() {
  try {
    localStorage.setItem('mp_music_liked', JSON.stringify(liked.value));
  } catch {
    /* 忽略 */
  }
}

async function loadStats() {
  try {
    stats.value = await client.get(props.api, '/stats');
    scanInfo.value = stats.value?.scan || scanInfo.value;
  } catch (error) {
    stats.value = null;
  }
}

/** 轮询扫描/刮削状态，扫描结束后刷新曲库。 */
async function pollScan() {
  // 空闲时不必每 2.5 秒打一次接口：4 次里只查 1 次（约 10 秒），
  // 有扫描在跑时保持 2.5 秒的实时进度
  if (!lastScanRunning && !scanInfo.value?.running) {
    scanIdleTicks += 1;
    if (scanIdleTicks % 4 !== 0) return
  } else {
    scanIdleTicks = 0;
  }
  try {
    const data = await client.get(props.api, '/scan/status');
    const wasRunning = lastScanRunning;
    // 状态没变就不写回响应式对象，避免扫描空闲时每 2.5 秒抖一下画面
    const signature = JSON.stringify([
      data.running, data.phase, data.current, data.files, data.tracks, data.message,
    ]);
    if (signature !== lastScanSignature) {
      lastScanSignature = signature;
      scanInfo.value = data;
    }
    lastScanRunning = !!data.running;
    if (wasRunning && !data.running) {
      await Promise.all([loadStats(), loadAlbums(), loadArtists()]);
      if (view.value === 'liked') await loadLikedTracks();
      if (view.value === 'folders') await refreshLocal();
    }
  } catch (error) {
    /* 轮询失败忽略 */
  }
}

async function loadAlbums(append = false) {
  loading.value = true;
  try {
    const data = await client.get(props.api, '/albums', {
      q: searchText.value.trim(),
      offset: append ? albums.value.length : 0,
      limit: 48,
    });
    total.value = data.total || 0;
    albums.value = append ? [...albums.value, ...(data.items || [])] : (data.items || []);
  } catch (error) {
    toast(error.message || '专辑加载失败');
  } finally {
    loading.value = false;
  }
}

async function loadArtists() {
  try {
    const data = await client.get(props.api, '/artists', { limit: 60 });
    artists.value = data.items || [];
  } catch (error) {
    artists.value = [];
  }
}

async function loadMore() {
  await loadAlbums(true);
}

async function loadLikedTracks() {
  const ids = [...liked.value];
  if (!ids.length) {
    likedTracks.value = [];
    return
  }
  likedLoading.value = true;
  try {
    const data = await client.get(props.api, '/tracks', { ids: ids.join(',') });
    const map = new Map((data.items || []).map((item) => [item.id, item]));
    likedTracks.value = ids.map((id) => map.get(id)).filter(Boolean);
  } catch (error) {
    likedTracks.value = [];
    toast(error.message || '收藏加载失败');
  } finally {
    likedLoading.value = false;
  }
}

async function playLiked(track, index) {
  queue.value = [...likedTracks.value];
  currentIndex.value = index;
  await playCurrent();
}

async function switchView(key) {
  view.value = key;
  albumDetail.value = null;
  neteaseDetail.value = null;
  searchResults.value = [];
  neteaseSearchResults.value = [];
  neteaseAlbumResults.value = [];
  folderResults.value = [];
  // 离开网易云页时停掉扫码轮询，避免后台一直请求
  if (key !== 'netease') {
    neteaseLoginOpen.value = false;
    stopQrPolling();
  }
  if (key === 'settings') return
  if (key === 'artists') await loadArtists();
  else if (key === 'liked') await loadLikedTracks();
  else if (key === 'folders') await refreshLocal();
  else if (key === 'netease') await loadNetease();
  else await loadAlbums();
}

/* ------------------------------------------------------------------ 网易云数据 */
async function loadNeteaseStatus(refresh = false) {
  try {
    const data = await client.get(props.api, '/netease/status', refresh ? { refresh: 1 } : {});
    netease.value = {
      logged_in: !!data.logged_in,
      profile: data.profile || {},
      quality: data.quality || 'exhigh',
      quality_options: data.quality_options || [],
    };
  } catch (error) {
    /* 状态获取失败时保持未登录展示 */
  }
}

async function loadNetease() {
  neteaseLoading.value = true;
  try {
    await loadNeteaseStatus();
    if (!netease.value.logged_in) {
      neteaseDaily.value = [];
      neteasePlaylists.value = [];
      neteaseLikedTracks.value = [];
      return
    }
    const [daily, playlists, liked] = await Promise.allSettled([
      client.get(props.api, '/netease/daily'),
      client.get(props.api, '/netease/playlists'),
      client.get(props.api, '/netease/liked'),
    ]);
    neteaseDaily.value = daily.status === 'fulfilled' ? daily.value.items || [] : [];
    neteasePlaylists.value = playlists.status === 'fulfilled' ? playlists.value.items || [] : [];
    if (liked.status === 'fulfilled') {
      neteaseLikedTracks.value = liked.value.items || [];
      neteaseLikedIds.value = (liked.value.ids || []).map((id) => String(id));
    }
  } finally {
    neteaseLoading.value = false;
  }
}

function switchNeteaseAccountFromSettings() {
  view.value = 'netease';
  neteaseLoginOpen.value = true;
  neteaseLoginTab.value = 'qr';
  startQrLogin();
}

function openNeteaseLogin() {
  neteaseLoginOpen.value = true;
  neteaseLoginTab.value = 'qr';
  startQrLogin();
}

function closeNeteaseLogin() {
  neteaseLoginOpen.value = false;
  stopQrPolling();
  neteaseQr.value = null;
  neteaseQrStatus.value = '';
}

function stopQrPolling() {
  if (neteaseQrTimer) {
    clearInterval(neteaseQrTimer);
    neteaseQrTimer = null;
  }
}

async function startQrLogin() {
  stopQrPolling();
  neteaseQrLoading.value = true;
  neteaseQrStatus.value = '正在获取二维码…';
  try {
    neteaseQr.value = await client.post(props.api, '/netease/qr/key', {});
    neteaseQrStatus.value = '请用网易云音乐 App 扫码';
    neteaseQrTimer = setInterval(pollQrLogin, 2500);
  } catch (error) {
    neteaseQrStatus.value = error.message || '二维码获取失败';
  } finally {
    neteaseQrLoading.value = false;
  }
}

async function pollQrLogin() {
  if (!neteaseQr.value?.key || !neteaseLoginOpen.value) return
  try {
    const data = await client.post(props.api, '/netease/qr/check', { key: neteaseQr.value.key });
    neteaseQrStatus.value = data.message || '';
    const code = Number(data.code) || 0;
    if (code === 803) {
      stopQrPolling();
      netease.value = {
        ...netease.value,
        logged_in: true,
        profile: data.profile || {},
      };
      toast('网易云登录成功');
      closeNeteaseLogin();
      await loadNetease();
    } else if (code === 800) {
      stopQrPolling();
      neteaseQrStatus.value = '二维码已过期，请刷新';
    }
  } catch (error) {
    /* 轮询失败静默重试 */
  }
}

async function sendSmsCode() {
  const phone = String(neteaseSms.value.phone || '').trim();
  if (!/^\d{6,15}$/.test(phone)) {
    toast('请输入正确的手机号');
    return
  }
  neteaseSms.value.sending = true;
  try {
    await client.post(props.api, '/netease/login/captcha/send', { phone });
    toast('验证码已发送');
    neteaseSms.value.countdown = 60;
    if (neteaseSmsTimer) clearInterval(neteaseSmsTimer);
    neteaseSmsTimer = setInterval(() => {
      neteaseSms.value.countdown -= 1;
      if (neteaseSms.value.countdown <= 0) {
        clearInterval(neteaseSmsTimer);
        neteaseSmsTimer = null;
      }
    }, 1000);
  } catch (error) {
    toast(error.message || '验证码发送失败');
  } finally {
    neteaseSms.value.sending = false;
  }
}

async function verifySmsCode() {
  const phone = String(neteaseSms.value.phone || '').trim();
  const captcha = String(neteaseSms.value.captcha || '').trim();
  if (!phone || !captcha) {
    toast('请输入手机号和验证码');
    return
  }
  neteaseSms.value.verifying = true;
  try {
    const data = await client.post(props.api, '/netease/login/captcha/verify', { phone, captcha });
    netease.value = { ...netease.value, logged_in: true, profile: data.profile || {} };
    toast('网易云登录成功');
    closeNeteaseLogin();
    await loadNetease();
  } catch (error) {
    toast(error.message || '登录失败');
  } finally {
    neteaseSms.value.verifying = false;
  }
}

async function loginByCookie() {
  const cookie = String(neteaseCookieLogin.value.cookie || '').trim();
  if (!cookie) {
    toast('请粘贴网易云 Cookie');
    return
  }
  neteaseCookieLogin.value.busy = true;
  try {
    const data = await client.post(props.api, '/netease/login/cookie', { cookie });
    netease.value = { ...netease.value, logged_in: true, profile: data.profile || {} };
    neteaseCookieLogin.value.cookie = '';
    toast('网易云登录成功');
    closeNeteaseLogin();
    await loadNetease();
  } catch (error) {
    toast(error.message || '登录失败');
  } finally {
    neteaseCookieLogin.value.busy = false;
  }
}

async function neteaseLogout() {
  try {
    await client.post(props.api, '/netease/logout', {});
  } catch {
    /* 忽略 */
  }
  netease.value = { ...netease.value, logged_in: false, profile: {} };
  neteaseDaily.value = [];
  neteasePlaylists.value = [];
  neteaseLikedTracks.value = [];
  neteaseLikedIds.value = [];
  neteaseDetail.value = null;
  toast('已退出网易云账号');
}

/** 每日推荐做成横向入口，点开才看全部。 */
function openNeteaseDailyDetail() {
  if (!neteaseDaily.value.length) return
  neteaseDetail.value = {
    kind: 'daily',
    id: 'netease-daily',
    title: '每日推荐',
    artist: '根据你的口味每日更新',
    cover_url: neteaseDaily.value[0]?.cover_url || '',
    track_count: neteaseDaily.value.length,
    tracks: neteaseDaily.value,
    loading: false,
  };
}

async function openNeteasePlaylist(playlist) {
  if (!playlist?.playlist_id) return
  neteaseDetailLoading.value = true;
  neteaseDetail.value = {
    kind: 'playlist',
    id: playlist.id,
    title: playlist.name,
    cover_url: playlist.cover_url,
    track_count: playlist.track_count,
    tracks: [],
    loading: true,
  };
  try {
    neteaseDetail.value = await client.get(props.api, '/netease/playlist', {
      playlist_id: playlist.playlist_id,
    });
  } catch (error) {
    toast(error.message || '歌单加载失败');
    neteaseDetail.value = null;
  } finally {
    neteaseDetailLoading.value = false;
  }
}

async function openNeteaseAlbum(album) {
  if (!album?.album_id) return
  neteaseDetailLoading.value = true;
  neteaseDetail.value = {
    kind: 'album',
    id: album.id,
    title: album.title,
    artist: album.artist,
    cover_url: album.cover_url,
    track_count: album.track_count,
    tracks: [],
    loading: true,
  };
  try {
    neteaseDetail.value = await client.get(props.api, '/netease/album', { album_id: album.album_id });
  } catch (error) {
    toast(error.message || '专辑加载失败');
    neteaseDetail.value = null;
  } finally {
    neteaseDetailLoading.value = false;
  }
}

function closeNeteaseDetail() {
  neteaseDetail.value = null;
}

/** 把详情页整张歌单追加到播放列表末尾，不打断当前播放。 */
function addDetailToQueue(detail) {
  const tracks = detail?.tracks || [];
  if (!tracks.length) return
  if (!queue.value.length) {
    queue.value = [...tracks];
    currentIndex.value = 0;
    playing.value = false;
    if (castOutput.value === 'device') submitCastQueue();
    toast(`已添加 ${tracks.length} 首到播放列表`);
    return
  }
  queue.value = [...queue.value, ...tracks];
  if (castOutput.value === 'device') submitCastQueue();
  toast(`已添加 ${tracks.length} 首到播放列表末尾`);
}

async function playNeteaseDetail() {
  const detail = neteaseDetail.value;
  if (!detail?.tracks?.length) return
  queue.value = detail.tracks;
  currentIndex.value = 0;
  await playCurrent();
  openNowPlaying();
}

async function playNeteaseList(list, index) {
  queue.value = [...list];
  currentIndex.value = index;
  await playCurrent();
}

async function toggleNeteaseLike(track) {
  const sourceId = String(track?.source_id || track?.id || '').replace('netease:', '');
  if (!sourceId) return
  const likedNow = neteaseLikedIds.value.includes(sourceId);
  try {
    await client.post(props.api, '/netease/like', { track_id: sourceId, like: !likedNow });
    // 同步曲目自身的喜欢状态：队列快照与迷你条都读这个字段
    if (track && typeof track === 'object') track.liked = !likedNow;
    if (likedNow) {
      neteaseLikedIds.value = neteaseLikedIds.value.filter((id) => id !== sourceId);
      neteaseLikedTracks.value = neteaseLikedTracks.value.filter((item) => item.source_id !== sourceId);
    } else {
      neteaseLikedIds.value = [...neteaseLikedIds.value, sourceId];
      if (!neteaseLikedTracks.value.some((item) => item.source_id === sourceId)) {
        neteaseLikedTracks.value = [track, ...neteaseLikedTracks.value];
      }
    }
    toast(likedNow ? '已取消网易云喜欢' : '已添加到网易云我喜欢');
  } catch (error) {
    toast(error.message || '操作失败');
  }
}

function openPlaylistPicker(track) {
  if (!netease.value.logged_in) {
    toast('请先登录网易云');
    openNeteaseLogin();
    return
  }
  playlistPickerTrack.value = track;
  playlistPickerOpen.value = true;
  if (!neteasePlaylists.value.length) loadNetease();
}

/** 「更多」菜单里把当前歌曲加到网易云歌单；本地歌曲没有网易云 ID，不能添加。 */
function openPlaylistPickerFromMenu() {
  const track = trackMenuTrack.value;
  trackMenuOpen.value = false;
  if (!track) return
  if (!isNeteaseTrack(track)) {
    toast('本地歌曲无法添加到网易云歌单，请切到网易云音源再试');
    return
  }
  openPlaylistPicker(track);
}

function closePlaylistPicker() {
  playlistPickerOpen.value = false;
  playlistPickerTrack.value = null;
}

async function addToNeteasePlaylist(playlist) {
  const track = playlistPickerTrack.value;
  if (!track || !playlist?.playlist_id) return
  if (Number(playlist.special_type) === 5) {
    toast('「我喜欢的音乐」请用爱心收藏');
    return
  }
  playlistPickerBusy.value = true;
  try {
    await client.post(props.api, '/netease/playlist/add', {
      playlist_id: playlist.playlist_id,
      track_id: track.source_id || track.id,
    });
    toast(`已添加到「${playlist.name}」`);
    closePlaylistPicker();
  } catch (error) {
    toast(error.message || '添加失败');
  } finally {
    playlistPickerBusy.value = false;
  }
}

function applyNeteaseQuality(track) {
  if (!track?.stream_base) return
  track.stream_url = `${track.stream_base}&level=${netease.value.quality}`;
}

async function switchNeteaseQuality(level) {
  if (!level || level === netease.value.quality) return
  qualityBusy.value = true;
  try {
    await client.post(props.api, '/netease/quality', { level });
    netease.value = { ...netease.value, quality: level };
    const patch = { quality_level: level };
    queue.value.forEach((item) => {
      if (isNeteaseTrack(item)) {
        Object.assign(item, patch);
        applyNeteaseQuality(item);
      }
    });
    if (current.value && isNeteaseTrack(current.value)) {
      Object.assign(current.value, patch);
      applyNeteaseQuality(current.value);
      if (playing.value) {
        const at = progress.value;
        await play();
        if (at > 0) seekTo(at);
      }
    }
    toast(`网易云音质已切换为${neteaseQualityLabel.value}`);
  } catch (error) {
    toast(error.message || '音质切换失败');
  } finally {
    qualityBusy.value = false;
  }
}

/** 按上次选择的显示方式刷新本地；没选过就保持空列表。 */
async function refreshLocal() {
  if (localMode.value === 'flat') await loadLocalTracks(true);
  else if (localMode.value === 'folders') await loadFolder('');
}

/** 从搜索结果直接进入某个本地文件夹。 */
async function openFolderFromSearch(path) {
  localMode.value = 'folders';
  try {
    localStorage.setItem(LOCAL_MODE_KEY, 'folders');
  } catch {
    /* 忽略 */
  }
  view.value = 'folders';
  await loadFolder(path);
}

/** 切换「无文件夹 / 文件夹」，选择会记住。 */
async function setLocalMode(mode) {
  localMode.value = mode;
  try {
    localStorage.setItem(LOCAL_MODE_KEY, mode);
  } catch {
    /* 忽略 */
  }
  if (mode === 'flat') await loadLocalTracks(true);
  else await loadFolder('');
}

async function loadLocalTracks(reset = false) {
  localLoading.value = true;
  try {
    const offset = reset ? 0 : localTracks.value.length;
    const data = await client.get(props.api, '/folders', {
      flat: 1,
      offset,
      limit: LOCAL_PAGE_SIZE,
    });
    localTotal.value = Number(data.total) || 0;
    const items = data.tracks || [];
    localTracks.value = reset ? items : [...localTracks.value, ...items];
  } catch (error) {
    toast(error.message || '本地曲目加载失败');
    if (reset) {
      localTracks.value = [];
      localTotal.value = 0;
    }
  } finally {
    localLoading.value = false;
  }
}

async function loadMoreLocal() {
  if (localLoading.value || localTracks.value.length >= localTotal.value) return
  await loadLocalTracks(false);
}

async function loadFolder(path = '') {
  folderLoading.value = true;
  try {
    const data = await client.get(props.api, '/folders', { path });
    folder.value = {
      path: data.path || '',
      parent: data.parent || '',
      roots: data.roots || [],
      dirs: data.dirs || [],
      tracks: data.tracks || [],
    };
  } catch (error) {
    toast(error.message || '目录加载失败');
    folder.value = { path: '', parent: '', roots: [], dirs: [], tracks: [] };
  } finally {
    folderLoading.value = false;
  }
}

async function playFolder() {
  if (!folder.value.tracks.length) return
  queue.value = folder.value.tracks;
  currentIndex.value = 0;
  await playCurrent();
}

async function onSettingsSaved() {
  await Promise.all([loadStats(), loadAlbums(), loadArtists(), loadLyricStyle(), loadCastState()]);
  await loadPlaybackInfo();
  // 歌词同步微调变化后立即重解析当前歌词
  if (current.value) await loadLyrics(current.value);
  toast('设置已生效');
}

async function loadLyricStyle() {
  try {
    const config = await client.get(props.api, '/config');
    lyricStyle.value = {
      fontSize: Number(config.lyrics_font_size) || 22,
      color: config.lyrics_color || '#ffffff',
      translationSize: Number(config.lyrics_translation_size) || 15,
      translationColor: config.lyrics_translation_color || '#b9b4c7',
    };
    mediaSessionEnabled.value = config.media_session_enabled !== false;
    lyricOffsetMs.value = Number(config.lyrics_offset_ms) || 0;
    castLyricOffsetMs.value = Number(config.cast_lyrics_offset_ms) || 0;
    setFadeSettings(config.fade_enabled !== false, Number(config.fade_seconds) || 1);
  } catch (error) {
    /* 读取失败时保持默认样式 */
  }
}

async function saveLyricStyle() {
  try {
    await client.post(props.api, '/config', {
      lyrics_font_size: lyricStyle.value.fontSize,
      lyrics_color: lyricStyle.value.color,
      lyrics_translation_size: lyricStyle.value.translationSize,
      lyrics_translation_color: lyricStyle.value.translationColor,
      lyrics_offset_ms: Number(lyricOffsetMs.value) || 0,
      cast_lyrics_offset_ms: Number(castLyricOffsetMs.value) || 0,
    });
    invalidateLyricMetrics();
    toast('歌词样式已保存');
  } catch (error) {
    toast(error.message || '保存失败');
  }
}

function toggleLyricPanel() {
  lyricPanelOpen.value = !lyricPanelOpen.value;
}

/** 点击歌词行跳到对应时间 */
function onLyricClick(index) {
  const line = lyricLines.value[index];
  const startTime = Number(line?.startTime);
  if (!isFinite(startTime)) return
  seekTo$1(startTime / 1000);
}

/** 悬浮歌词浮层载荷：当前行 + 下一行，歌名/歌手作为小字标题。 */
function lyricOverlayPayload() {
  const track = current.value;
  if (!track) return null
  const lines = lyricLines.value;
  const textAt = (index) => String(lines[index]?.text || '').trim();
  const index = activeLyricIndex.value;
  let next = '';
  for (let i = Math.max(0, index + 1); i < lines.length; i++) {
    if (textAt(i)) {
      next = textAt(i);
      break
    }
  }
  const title = [track.title_zh || track.title || '', track.artist || ''].filter(Boolean).join(' - ');
  return {
    enabled: true,
    title,
    current: index >= 0 ? textAt(index) : '',
    next,
    isPlaying: !!activePlaying.value,
    align: 'center',
    fontSize: Math.min(26, Math.max(14, Number(lyricStyle.value.fontSize) || 18)),
    opacity: 0.92,
    locked: false,
  }
}

function syncLyricOverlay() {
  if (!lyricOverlaySupported.value) return
  if (!lyricOverlayEnabled.value) {
    hideNativeLyricOverlay();
    return
  }
  const payload = lyricOverlayPayload();
  if (!payload) {
    hideNativeLyricOverlay();
    return
  }
  updateNativeLyricOverlay(payload);
}

function toggleLyricOverlay() {
  lyricOverlayEnabled.value = !lyricOverlayEnabled.value;
  localStorage.setItem(LYRIC_OVERLAY_KEY, lyricOverlayEnabled.value ? '1' : '0');
  syncLyricOverlay();
  toast(lyricOverlayEnabled.value ? '已开启悬浮歌词' : '已关闭悬浮歌词');
}

/* ------------------------------------------------------------------ 导航与详情 */
async function openAlbum(album) {
  if (!album?.album_key) return
  loading.value = true;
  try {
    albumDetail.value = await client.get(props.api, '/album', { album_key: album.album_key });
  } catch (error) {
    toast(error.message || '专辑加载失败');
  } finally {
    loading.value = false;
  }
}

function closeAlbum() {
  albumDetail.value = null;
}

async function playAlbum(album) {
  try {
    let detail = albumDetail.value;
    if (!detail || detail.album_key !== album.album_key) {
      detail = await client.get(props.api, '/album', { album_key: album.album_key });
      albumDetail.value = detail;
    }
    queue.value = detail.tracks || [];
    currentIndex.value = 0;
    await playCurrent();
  } catch (error) {
    toast(error.message || '播放失败');
  }
}

async function playTrack(track, index) {
  if (albumDetail.value?.tracks?.length) {
    queue.value = albumDetail.value.tracks;
    currentIndex.value = index;
  } else if (view.value === 'search') {
    queue.value = searchResults.value;
    currentIndex.value = index;
  } else if (view.value === 'folders') {
    const list = localMode.value === 'flat' ? localTracks.value : folder.value.tracks;
    if (list.length) {
      queue.value = list;
      currentIndex.value = index;
    }
  }
  await playCurrent();
}

async function playArtist(artist) {
  searchText.value = artist.name;
  await doSearch();
}

let searchSeq = 0;
async function doSearch() {
  const keyword = searchText.value.trim();
  searchSeq += 1;
  const seq = searchSeq;
  if (!keyword) {
    view.value = 'albums';
    searchResults.value = [];
    neteaseSearchResults.value = [];
    neteaseAlbumResults.value = [];
    folderResults.value = [];
    loading.value = false;
    return
  }
  loading.value = true;
  neteaseSearching.value = true;
  try {
    // 本地歌曲、本地文件夹、网易云歌曲、网易云专辑一起查，结果分组展示
    const [local, folders, songs, albums] = await Promise.allSettled([
      client.get(props.api, '/search', { q: keyword, limit: 60 }),
      client.get(props.api, '/search/folders', { q: keyword }),
      client.get(props.api, '/netease/search', { q: keyword, limit: 30 }),
      client.get(props.api, '/netease/search/albums', { q: keyword, limit: 12 }),
    ]);
    // 输入变化很快时，只采用最后一次请求的结果
    if (seq !== searchSeq) return
    searchResults.value = local.status === 'fulfilled' ? local.value.items || [] : [];
    folderResults.value = folders.status === 'fulfilled' ? folders.value.items || [] : [];
    neteaseSearchResults.value = songs.status === 'fulfilled' ? songs.value.items || [] : [];
    neteaseAlbumResults.value = albums.status === 'fulfilled' ? albums.value.items || [] : [];
    view.value = 'search';
    albumDetail.value = null;
    neteaseDetail.value = null;
  } catch (error) {
    if (seq === searchSeq) toast(error.message || '搜索失败');
  } finally {
    if (seq === searchSeq) {
      loading.value = false;
      neteaseSearching.value = false;
    }
  }
}

// 搜索框实时更新，输入停顿 200ms 后自动搜索
let searchDebounce = null;
watch(searchText, (value) => {
  if (searchDebounce) clearTimeout(searchDebounce);
  const keyword = String(value || '').trim();
  if (!keyword) {
    if (view.value === 'search') {
      view.value = 'albums';
      searchResults.value = [];
      neteaseSearchResults.value = [];
      neteaseAlbumResults.value = [];
      folderResults.value = [];
      loadAlbums();
    }
    return
  }
  searchDebounce = setTimeout(() => {
    doSearch();
  }, 200);
});

/* ------------------------------------------------------------------ DLNA 投送 */
function subnetHint() {
  const host = String(location.hostname || '');
  const match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  return match ? `${match[1]}.${match[2]}.${match[3]}.0/24` : ''
}

async function loadCastDevices(scan = false) {
  castScanning.value = true;
  try {
    const data = scan
      ? await client.post(props.api, '/cast/devices/refresh', { subnet: subnetHint() })
      : await client.get(props.api, '/cast/devices');
    castDevices.value = data.devices || [];
    if ((scan || data.scanning) && data.scanning) {
      setTimeout(() => loadCastDevices(false), 1600);
    }
  } catch (error) {
    toast(error.message || '设备搜索失败');
  } finally {
    castScanning.value = false;
  }
}

async function loadCastState() {
  try {
    const data = await client.get(props.api, '/cast/state');
    const session = data.session || {};
    // 网页端正在播放时不接管投送会话，避免旧会话把本地播放暂停；
    // 其余情况只要会话输出仍是设备就恢复，不能因 transport 暂时 STOPPED 丢掉投送输出
    const el = getExistingAudio();
    const localActive = !!el && !el.paused && !el.ended;
    const deviceSession = session.output === 'device' && !localActive;
    castOutput.value = deviceSession ? 'device' : 'web';
    if (deviceSession && Array.isArray(data.tracks) && data.tracks.length) {
      queue.value = data.tracks;
      currentIndex.value = Math.min(Number(session.index) || 0, data.tracks.length - 1);
    } else if (deviceSession && Array.isArray(session.queue) && session.queue.length) {
      queue.value = session.queue.map((id) => ({ id }));
      currentIndex.value = Math.min(Number(session.index) || 0, session.queue.length - 1);
    }
    if (deviceSession) {
      castDevice.value = { udn: session.device_udn || '', name: session.device_name || '投送设备' };
      applyCastSession(session);
      progress.value = Number(session.position_sec) || 0;
      duration.value = Number(session.duration_sec) || 0;
      playing.value = isCastPlaying();
      castCodec.value = session.effective_codec || 'direct';
      castBitrate.value = Number(session.effective_bitrate) || 0;
      castProgressAt = Date.now();
      if (['list', 'single', 'shuffle'].includes(session.play_mode)) playMode.value = session.play_mode;
      const level = session.device_volume;
      if (typeof level === 'number' && Number.isFinite(level)) {
        volume.value = Math.min(1, Math.max(0, level / 100));
      }
      getExistingAudio()?.pause();
      syncCastNowPlaying(true);
    }
    if (Array.isArray(data.devices) && data.devices.length) castDevices.value = data.devices;
  } catch (error) {
    /* 忽略：投送状态读取失败不影响本地播放 */
  }
}

async function loadPlaybackInfo() {
  const track = current.value;
  // 网易云在线歌曲没有本地文件，不走本地直出/转码探测，避免请求本地曲目报错
  if (!track?.id || isNeteaseTrack(track) || castOutput.value === 'device') {
    playbackInfo.value = null;
    return
  }
  const seq = ++playbackInfoSeq;
  try {
    const data = await client.get(props.api, '/playback/info', {
      track_id: track.id,
      force: fallbackTranscode.value ? 1 : 0,
    });
    if (seq === playbackInfoSeq) playbackInfo.value = data;
  } catch {
    if (seq === playbackInfoSeq) playbackInfo.value = null;
  }
}

async function openCastInfo(device) {
  castInfoDevice.value = device;
  castInfoOpen.value = true;
  castInfoLoading.value = true;
  castInfo.value = null;
  castInfoError.value = '';
  try {
    const data = await client.get(props.api, '/cast/capabilities', {
      udn: device?.udn || device?.location || '',
      track_id: current.value?.id || '',
    });
    castInfo.value = data;
    if (data.device) castInfoDevice.value = { ...device, ...data.device };
  } catch (error) {
    castInfoError.value = error.message || '读取设备格式失败';
  } finally {
    castInfoLoading.value = false;
  }
}

function closeCastInfo() {
  castInfoOpen.value = false;
}

function toggleCastPanel() {
  castPanelOpen.value = !castPanelOpen.value;
  if (castPanelOpen.value) {
    barCastOpen.value = false;
    loadCastDevices(false);
  }
}

/** 迷你播放栏里直接向上弹出设备列表，不跳转播放页。 */
function toggleBarCast() {
  barCastOpen.value = !barCastOpen.value;
  if (barCastOpen.value) {
    castPanelOpen.value = false;
    loadCastDevices(false);
  }
}

async function refreshCastDevices() {
  await loadCastDevices(true);
}

async function submitCastQueue() {
  if (!queue.value.length) return
  // 同时上报完整曲目信息，后端靠它投送不在本地库的在线歌曲
  await client.post(props.api, '/cast/queue', {
    queue: queue.value.map((item) => item.id),
    tracks: queue.value,
    index: Math.max(0, currentIndex.value),
    shuffle_seed: 0,
  });
}

async function chooseCastDevice(device) {
  if (!device?.udn || castBusy.value) return
  if (device.online === false) {
    toast('设备当前离线，点刷新重试');
    return
  }
  castBusy.value = true;
  try {
    const position = progress.value || 0;
    const trackId = current.value?.id || '';
    await submitCastQueue();
    const result = await client.post(props.api, '/cast/output', {
      target: 'device',
      device_udn: device.udn,
      track_id: trackId,
      position,
      tracks: queue.value,
    });
    castOutput.value = 'device';
    castDevice.value = device;
    applyCastSession(result?.session);
    castProgressAt = Date.now();
    castPanelOpen.value = false;
    barCastOpen.value = false;
    getExistingAudio()?.pause();
    const level = result?.device_volume ?? result?.session?.device_volume;
    if (typeof level === 'number' && Number.isFinite(level)) {
      volume.value = Math.min(1, Math.max(0, level / 100));
    }
    toast(`已投送到 ${device.name}`);
    syncCastNowPlaying(true);
  } catch (error) {
    toast(error.message || '投送失败');
  } finally {
    castBusy.value = false;
  }
}

async function chooseWebOutput() {
  if (castBusy.value) return
  castBusy.value = true;
  const position = progress.value || 0;
  try {
    await client.post(props.api, '/cast/output', { target: 'web' });
    castOutput.value = 'web';
    castDevice.value = null;
    resetCastState();
    clearCastHold();
    clearCastNowPlaying();
    castPanelOpen.value = false;
    barCastOpen.value = false;
    playing.value = false;
    volume.value = savedWebVolume;
    const track = current.value;
    if (track?.stream_url) {
      const el = getAudio();
      el.src = client.assetUrl(track.stream_url);
      el.dataset.trackId = String(track.id);
      el.currentTime = Math.max(0, position);
      resumeWithFade();
    }
    toast('已切回网页播放');
  } catch (error) {
    toast(error.message || '切换失败');
  } finally {
    castBusy.value = false;
  }
}

async function toggleCastPlayback() {
  if (castCommandPending.value) return
  // 动作由设备确认状态决定，而不是本地可能过期的 playing
  const action = isCastPlaying() ? 'pause' : 'play';
  const result = await castControl(action);
  if (!result.ok) {
    // 失败时回读设备真实状态，不保持错误的播放图标
    await resyncCastStatus();
    return
  }
  playing.value = isCastPlaying();
  castProgressAt = Date.now();
  if (action === 'play') {
    // 播放是异步确认的：稍后再拉一次，让图标随设备真实状态变化
    setTimeout(() => resyncCastStatus(), 900);
  }
}

/** 回读一次投送状态（不改变队列与进度，只对齐播放状态）。 */
async function resyncCastStatus() {
  if (castOutput.value !== 'device') return
  try {
    const data = await client.get(props.api, '/cast/status');
    const session = data.session || {};
    applyCastSession(session);
    playing.value = isCastPlaying();
    if (!isCastPlaying() && session.last_error) {
      toast(`投送状态：${session.last_error}`);
    }
  } catch {
    /* 设备暂时不可达时保持现状 */
  }
}

async function castControl(action, value) {
  try {
    const payload = value === undefined ? { action } : { action, value };
    const data = await sendCastCommand(props.api, payload);
    applyCastSession(data?.session);
    // 设备对 pause/play 的确认是异步的：先按命令意图更新本地状态，
    // 否则频谱/VU 会等 4 秒轮询才发现已经暂停，看起来「声音停了还在动」
    if (action === 'pause' || action === 'stop') {
      castTransportState.value = 'PAUSED_PLAYBACK';
      clearCastHold();
    } else if (action === 'play' || action === 'resume') {
      castTransportState.value = 'PLAYING';
      // 恢复播放要等设备缓冲，时间轴先停在当前位置
      beginCastResumeHold(progress.value || 0);
    } else if (action === 'seek') {
      // 跳转后设备也要缓冲，频谱先在目标位置等声音
      beginCastResumeHold(Number(value) || 0);
    }
    if (action === 'stop') clearCastNowPlaying();
    else syncCastNowPlaying(true);
    return { ok: true, data }
  } catch (error) {
    toast(error.message || '投送控制失败');
    return { ok: false, error }
  }
}

async function pollCastStatus() {
  if (castOutput.value !== 'device' || castPollInflight) return
  castPollInflight = true;
  try {
    const data = await client.get(props.api, '/cast/status');
    const session = data.session || {};
    castCodec.value = session.effective_codec || castCodec.value;
    castBitrate.value = Number(session.effective_bitrate) || castBitrate.value;
    duration.value = Number(session.duration_sec) || duration.value;
    // 有命令在执行时不用旧轮询结果覆盖状态
    if (!castCommandPending.value) {
      applyCastSession(session);
      playing.value = isCastPlaying();
    }
    const reported = Number(session.position_sec) || 0;
    if (castHolding()) {
      // 设备还在缓冲（恢复播放/跳转后）：时间轴停在目标位置，等设备位置真正前进再解冻。
      // 这样频谱/VU/歌词都不会在声音出来之前先走。
      progress.value = castHoldFrom;
      if (reported >= castHoldFrom + 0.35) endCastResumeHold(reported);
      else scheduleCastHoldPoll();
    } else {
      // 设备回报的位置偏粗/偏慢（部分音箱常见 3 秒才跳一次）：播放中只前进不后退，
      // 否则每次轮询都会把频谱和进度条往回拽一下，看起来就是「卡一下」
      const projected = progress.value + Math.max(0, (Date.now() - castProgressAt) / 1000);
      const behind = projected - reported;
      // 暂停、刚 seek、或偏差过大（真跳转/失步）时以设备为准，其余保持外推
      const trustDevice = !isCastPlaying() || Date.now() - lyricSeekAt < 2500 || behind <= 0.15 || behind > 5;
      progress.value = trustDevice ? reported : projected;
      castProgressAt = Date.now();
    }
    const level = session.device_volume;
    if (typeof level === 'number' && Number.isFinite(level) && Date.now() - volumeTouchedAt > 1500) {
      volume.value = Math.min(1, Math.max(0, level / 100));
    }
    if (session.device_name) {
      castDevice.value = { ...(castDevice.value || {}), udn: session.device_udn || '', name: session.device_name };
    }
    if (Array.isArray(session.queue) && session.queue.length) {
      const index = Number(session.index) || 0;
      currentIndex.value = index;
      if (queue.value[index] && queue.value[index].id !== session.queue[index] && data.track) {
        const nextQueue = [...queue.value];
        nextQueue[index] = data.track;
        queue.value = nextQueue;
      }
    }
    if (data.track && (!current.value || current.value.id !== data.track.id)) {
      // 服务端自动切歌后保持界面跟随
      const found = queue.value.findIndex((item) => item.id === data.track.id);
      if (found >= 0) currentIndex.value = found;
      loadLyrics(data.track);
      updateMediaSession(data.track);
    }
    syncCastNowPlaying();
  } catch (error) {
    /* 静默失败，下一轮继续 */
  } finally {
    castPollInflight = false;
  }
}

let castPollTimer = null;

/* ------------------------------------------------------------------ 投送时的手机通知栏 */
// 投送时声音在设备上，App 原生播放是停的；但 setNowPlaying 不要求原生播放，
// 这里主动把曲目信息推给 App，手机通知栏/锁屏就能像本机播放一样显示并控制投送。
let castNowPlayingAt = 0;
let castNowPlayingOn = false;

function syncCastNowPlaying(force = false) {
  if (!isNativeHost()) return
  if (castOutput.value !== 'device' || !current.value) return
  const now = Date.now();
  if (!force && now - castNowPlayingAt < 900) return
  castNowPlayingAt = now;
  const track = current.value;
  const total = Number(duration.value) || Number(track.duration) || 0;
  const pos = Math.min(
    total || Number.MAX_SAFE_INTEGER,
    Math.max(0, Number(displayProgress.value) || 0),
  );
  const mode = playMode.value;
  // App 2.0.10+：显式告知缓冲态，通知栏/锁屏进度条会停在当前位置，等设备真正出声再走
  const buffering = castHolding() || String(castTransportState.value || '') === 'TRANSITIONING';
  nativeSetNowPlaying({
    title: track.title_zh || track.title || '未在播放',
    artist: track.artist || '',
    album: track.album || '',
    artworkUrl: nativeArtworkUrl(track.cover_url),
    durationMs: Math.round(total * 1000),
    positionMs: Math.round(pos * 1000),
    isPlaying: isCastPlaying(),
    isBuffering: buffering,
    rate: 1,
    canNext: queue.value.length > 1,
    canPrevious: queue.value.length > 1,
    canSeek: true,
    liked: !!isLiked.value,
    lyrics: String(lyricLines.value[activeLyricIndex.value]?.text || ''),
    customActions: [
      {
        id: 'mode',
        title: PLAY_MODE_TITLES[mode] || PLAY_MODE_TITLES.list,
        icon: PLAY_MODE_ICONS[mode] || PLAY_MODE_ICONS.list,
        active: mode !== 'list',
      },
    ],
  }).catch(() => {});
  castNowPlayingOn = true;
}

function clearCastNowPlaying() {
  if (!castNowPlayingOn) return
  castNowPlayingOn = false;
  castNowPlayingAt = 0;
  nativeClearNowPlaying().catch(() => {});
}

watch(castOutput, (value) => {
  if (value === 'device') syncCastNowPlaying(true);
  else clearCastNowPlaying();
});

/* ------------------------------------------------------------------ 系统媒体通知 */
let castRouterActive = true;

/** 系统媒体键优先跟随投送设备；未投送时返回 false 交给全局播放内核。 */
function routeCastControl(action, value) {
  if (!castRouterActive || castOutput.value !== 'device') return false
  castControl(action, value);
  return true
}

async function playCurrent() {
  const track = current.value;
  if (!track?.stream_url) return
  if (castOutput.value === 'device' && castDevice.value) {
    getExistingAudio()?.pause();
    playing.value = false;
    progress.value = 0;
    lyricTime.value = 0;
    updateMediaSession(track);
    try {
      await submitCastQueue();
      const result = await client.post(props.api, '/cast/play', {
        track_id: track.id,
        device_udn: castDevice.value.udn,
        position: 0,
      });
      applyCastSession(result?.session);
      playing.value = true;
      // 新曲目设备同样要缓冲，频谱等声音出来再走
      beginCastResumeHold(0);
    } catch (error) {
      toast(error.message || '投送失败');
    }
    return
  }
  lyricTime.value = 0;
  await play();
}

function togglePlay() {
  if (!current.value) {
    if (albums.value.length) playAlbum(albums.value[0]);
    return
  }
  if (castOutput.value === 'device') {
    toggleCastPlayback();
    return
  }
  // 交给播放内核判断：App 原生播放时 <audio> 的 dataset 始终为空，
  // 以前走下面的 el.dataset 分支会误判成「还没加载」，点暂停反而重新播了一遍。
  toggle();
}

/** 投送切歌：后端会立即推进队列，这里同步更新界面，不等下一轮轮询。 */
async function castSkip(delta) {
  const result = await castControl(delta > 0 ? 'next' : 'prev');
  if (!result.ok) return
  const session = result.data?.session || {};
  if (Array.isArray(session.queue) && session.queue.length) {
    const index = Number(session.index) || 0;
    currentIndex.value = Math.max(0, Math.min(index, session.queue.length - 1));
  }
  // 切歌后立即把进度/歌词拉回新歌开头，避免沿用上一首的末尾位置
  progress.value = Number(session.position_sec) || 0;
  duration.value = Number(session.duration_sec) || duration.value;
  lyricTime.value = 0;
  lyricClock.value = 0;
  castProgressAt = Date.now();
  applyCastSession(session);
  playing.value = isCastPlaying();
  // 切歌后设备要缓冲，频谱在新歌起点等声音
  beginCastResumeHold(progress.value);
}

function next$1(auto = false) {
  if (!queue.value.length) return
  if (castOutput.value === 'device') {
    castSkip(1);
    return
  }
  next(auto);
}

function prev$1() {
  if (!queue.value.length) return
  if (castOutput.value === 'device') {
    castSkip(-1);
    return
  }
  prev();
}

function seekTo$1(seconds) {
  lyricSeekAt = Date.now();
  if (castOutput.value === 'device') {
    castControl('seek', Math.max(0, seconds));
    progress.value = Math.max(0, seconds);
    lyricTime.value = progress.value;
    return
  }
  seekTo(seconds);
  lyricTime.value = progress.value;
}

let seekBarEl = null;

/**
 * 按指针位置算目标时间。
 * 注意总时长用模块里的 duration（原生播放由宿主事件维护），
 * 不能再只看 <audio>.duration —— App 原生播放没有可用的音频元素，之前因此点/拖都没反应。
 */
function seekTarget(event, el = event.currentTarget) {
  if (!el) return null
  const rect = el.getBoundingClientRect();
  if (!rect.width) return null
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  const total = Number(duration.value) || Number(getExistingAudio()?.duration) || 0;
  if (!isFinite(total) || total <= 0) return null
  return ratio * total
}

function startSeek(event) {
  const target = seekTarget(event);
  if (target == null) return
  seekBarEl = event.currentTarget;
  seekDragging.value = true;
  seekPreview.value = target;
  try {
    seekBarEl.setPointerCapture?.(event.pointerId);
  } catch {
    /* 忽略 */
  }
}

function moveSeek(event) {
  if (!seekDragging.value || !seekBarEl) return
  const target = seekTarget(event, seekBarEl);
  if (target != null) seekPreview.value = target;
}

function endSeek(event) {
  if (!seekDragging.value) return
  const el = seekBarEl || event.currentTarget;
  const target = seekTarget(event, el);
  seekDragging.value = false;
  seekBarEl = null;
  if (target != null) seekTo$1(target);
}

function cancelSeek() {
  seekDragging.value = false;
  seekBarEl = null;
}

function applyVolume() {
  volumeTouchedAt = Date.now();
  if (castOutput.value === 'device') {
    clearTimeout(castVolumeTimer);
    castVolumeTimer = setTimeout(() => {
      castControl('volume', Math.round(volume.value * 100));
    }, 180);
    return
  }
  savedWebVolume = volume.value;
  const el = getExistingAudio();
  if (el) el.volume = volume.value;
  try {
    localStorage.setItem('mp_music_volume', String(volume.value));
  } catch {
    /* 忽略 */
  }
}

function closeVolumeNow() {
  volOpen.value = false;
}

function closeVolumeNpNow() {
  volOpenNp.value = false;
}

/** 点一下打开音量滑杆，再点一下关闭（不再跟随鼠标移入移出）。 */
function onVolumeButtonClick(kind = 'bar') {
  if (kind === 'bar') {
    if (volOpen.value) closeVolumeNow();
    else openVolume();
  } else if (volOpenNp.value) closeVolumeNpNow();
  else openVolumeNp();
}

function toggleMute() {
  if (castOutput.value === 'device') {
    if (volume.value > 0) {
      preMuteVolume = volume.value;
      volume.value = 0;
    } else {
      volume.value = preMuteVolume > 0 ? preMuteVolume : 0.5;
    }
    applyVolume();
    return
  }
  volume.value = volume.value > 0 ? 0 : savedWebVolume > 0 ? savedWebVolume : 0.8;
  applyVolume();
}

function nudgeVolume(delta) {
  volume.value = Math.min(1, Math.max(0, Math.round((volume.value + delta) * 100) / 100));
  applyVolume();
}

function onVolumeWheel(event) {
  const step = event.deltaY < 0 ? 0.05 : -0.05;
  volume.value = Math.min(1, Math.max(0, Math.round((volume.value + step) * 100) / 100));
  applyVolume();
}

let volDragging = false;
let volDragTarget = null;
function openVolume() {
  volOpen.value = true;
}

function openVolumeNp() {
  volOpenNp.value = true;
}

function volumeFromEvent(event) {
  const track = volDragTarget || volTrack.value;
  if (!track) return
  const rect = track.getBoundingClientRect();
  volume.value = Math.min(1, Math.max(0, (rect.bottom - event.clientY) / rect.height));
  applyVolume();
}

function startVolumeDrag(event, target) {
  volDragTarget = target || volTrack.value;
  volDragging = true;
  volumeFromEvent(event);
  event.preventDefault();
}

function onVolumeMove(event) {
  if (volDragging) volumeFromEvent(event);
}

function stopVolumeDrag() {
  volDragging = false;
}

function resetPreview() {
  previewOpen.value = false;
  previewItem.value = null;
  previewData.value = null;
  previewLoading.value = false;
}

function openCoverPicker(track = current.value, origin = 'player') {
  const target = track || current.value;
  if (!target) return
  matchTrack.value = target;
  matchOrigin.value = origin;
  resetPreview();
  // 按歌曲名 + 艺人搜索，专辑名经常是目录名或缺失
  coverQuery.value = [target.title, target.artist].filter(Boolean).join(' ');
  coverPickerOpen.value = true;
  searchCovers();
}

function closeCoverPicker() {
  coverPickerOpen.value = false;
  resetPreview();
}

function openMatchFromMenu() {
  const track = trackMenuTrack.value;
  const origin = trackMenuOrigin.value;
  trackMenuOpen.value = false;
  if (track) openCoverPicker(track, origin);
}

async function searchCovers() {
  const target = matchTrack.value || current.value;
  if (!target) return
  // 先清掉上一次的候选与预览，避免重新打开或切换来源时旧内容先闪一下
  coverCandidates.value = [];
  resetPreview();
  coverSearching.value = true;
  try {
    const data = await client.get(props.api, '/match/candidates', {
      track_id: target.id,
      q: coverQuery.value,
      source: matchSource.value,
    });
    coverCandidates.value = data.items || [];
  } catch (error) {
    coverCandidates.value = [];
    toast(error.message || '匹配搜索失败');
  } finally {
    coverSearching.value = false;
  }
}

async function previewLyrics(item) {
  previewItem.value = item;
  previewOpen.value = true;
  previewLoading.value = true;
  previewData.value = null;
  try {
    previewData.value = await client.get(props.api, '/match/preview', {
      title: item.title,
      artist: item.artist,
      source: item.source,
    });
  } catch (error) {
    previewData.value = { has_lyrics: false, has_translation: false, lyrics: '', translated: '' };
    toast(error.message || '歌词预览失败');
  } finally {
    previewLoading.value = false;
  }
}

const previewLines = computed(() => {
  const data = previewData.value;
  if (!data?.lyrics) return []
  const lines = parseLrc(String(data.lyrics || ''));
  const translated = data.translated ? parseLrc(String(data.translated)) : [];
  const transMap = translated.map((item) => ({
    time: item.startTime,
    text: (item.words || []).map((word) => word.word).join('').trim(),
  }));
  return lines
    .slice(0, 16)
    .map((line) => ({
      text: (line.words || []).map((word) => word.word).join('').trim(),
      translation: transMap.find((item) => Math.abs(item.time - line.startTime) <= 1200)?.text || '',
    }))
    .filter((line) => line.text)
});

function updateTrackInLists(trackId, patch) {
  const apply = (item) => {
    if (item?.id === trackId) Object.assign(item, patch);
  };
  queue.value.forEach(apply);
  folder.value.tracks.forEach(apply);
  localTracks.value.forEach(apply);
  searchResults.value.forEach(apply);
  likedTracks.value.forEach(apply);
  albumDetail.value?.tracks?.forEach(apply);
}

async function refreshAfterMatch(albumKey) {
  loadAlbums();
  if (view.value === 'folders') {
    if (localMode.value === 'flat') await loadLocalTracks(true);
    else await loadFolder(folder.value.path || '');
  } else if (view.value === 'search') {
    await doSearch();
  } else if (view.value === 'liked') {
    await loadLikedTracks();
  }
  if (albumDetail.value && albumKey) {
    try {
      albumDetail.value = await client.get(props.api, '/album', { album_key: albumKey });
    } catch {
      /* 专辑刷新失败时保留原详情 */
    }
  }
}

async function applyCover(item) {
  const target = matchTrack.value || current.value;
  if (!target) return
  const trackId = target.id;
  const isCurrent = current.value?.id === trackId;
  const origin = matchOrigin.value;
  try {
    const result = await client.post(props.api, '/match/apply', {
      track_id: trackId,
      title: item.title,
      title_zh: item.title_zh || '',
      artist: item.artist,
      album: item.album,
      cover_url: item.cover_url,
      source: item.source,
    });
    const patch = {
      title: result.title,
      title_zh: result.title_zh || '',
      artist: result.artist,
      album: result.album,
      album_key: result.album_key,
      cover_url: result.cover_url,
      match_source: result.match_source,
      match_source_label: result.match_source_label,
    };
    updateTrackInLists(trackId, patch);
    if (isCurrent && current.value) {
      Object.assign(current.value, patch);
      lyricRawText.value = String(result.lyrics || '');
      lyricRawTranslated.value = String(result.translated || '');
      lyricLines.value = result.lyrics
        ? markRaw(parseLyricLines(lyricRawText.value, lyricRawTranslated.value))
        : [];
      lyricSource.value = result.lyrics ? lyricSourceLabel(result.lyric_source) : '';
      lyricTime.value = getExistingAudio()?.currentTime || progress.value;
    }
    coverVersion.value = Date.now();
    closeCoverPicker();
    // 播放页进来的匹配：应用后直接回到播放页；目录列表进来的留在列表
    if (origin === 'player' && isCurrent) npOpen.value = true;
    const sourceLabel = result.match_source_label || matchSourceLabel(item.source);
    const name = `${displayTitle(result)} - ${result.artist}`;
    const sourceText = sourceLabel ? `（${sourceLabel}）` : '';
    toast(result.lyrics ? `已匹配：${name}${sourceText}，封面和歌词已更新` : `已匹配：${name}${sourceText}，但未找到歌词`);
    await refreshAfterMatch(result.album_key);
    if (writeBackEnabled.value && String(trackId).startsWith('local:')) {
      try {
        const written = await client.post(props.api, '/match/writeback', { track_id: trackId });
        if (written.lyrics_written === false) {
          toast('歌曲信息和封面已写入，但当前格式不支持写入歌词');
        } else {
          // 歌词已写进音频文件，后续自动模式会优先使用本地歌词
          lyricSourceMode.value = 'auto';
          try {
            localStorage.setItem(LYRIC_SOURCE_KEY, 'auto');
          } catch {
            /* 忽略 */
          }
          if (isCurrent) lyricSource.value = '本地歌词（已匹配）';
          toast('匹配结果已写入歌曲文件，歌词来源已切为自动（本地优先）');
          hostToast?.success?.('匹配结果已写入歌曲文件');
        }
      } catch (error) {
        toast(error.message || '写回失败');
      }
    }
  } catch (error) {
    toast(error.message || '匹配失败');
  }
}

function toggleLike() {
  const track = current.value;
  if (!track) return
  // 网易云在线歌曲：爱心直接同步到网易云「我喜欢」
  if (isNeteaseTrack(track)) {
    toggleNeteaseLike(track);
    return
  }
  if (liked.value.includes(track.id)) {
    liked.value = liked.value.filter((id) => id !== track.id);
    likedTracks.value = likedTracks.value.filter((item) => item.id !== track.id);
    toast('已取消喜欢');
  } else {
    liked.value = [...liked.value, track.id];
    if (view.value === 'liked') {
      likedTracks.value = [track, ...likedTracks.value.filter((item) => item.id !== track.id)];
    }
    toast('已加入我喜欢');
  }
  saveLiked();
}

function selectQueue(index) {
  currentIndex.value = index;
  playCurrent();
}

/* ------------------------------------------------------------------ 播放列表编辑 */
const queueDragIndex = ref(-1);
const queueDragOver = ref(-1);

/** 从曲库把单曲加入右侧播放列表；mode=next 时插到当前歌曲之后。 */
function addTrackToQueue(track, mode = 'end') {
  if (!track?.id) return
  if (!queue.value.length) {
    queue.value = [track];
    currentIndex.value = 0;
    playing.value = false;
    toast('已添加到播放列表');
    return
  }
  if (mode === 'next') {
    const at = Math.max(0, Math.min(queue.value.length, currentIndex.value + 1));
    queue.value.splice(at, 0, track);
    if (castOutput.value === 'device') submitCastQueue();
    toast('已设为下一首播放');
    return
  }
  queue.value.push(track);
  if (castOutput.value === 'device') submitCastQueue();
  toast(`已添加到播放列表（第 ${queue.value.length} 首）`);
}

function moveQueue(from, to) {
  if (from === to || from < 0 || to < 0) return
  if (from >= queue.value.length || to >= queue.value.length) return
  const items = [...queue.value];
  const [item] = items.splice(from, 1);
  items.splice(to, 0, item);
  const current = currentIndex.value;
  let next = current;
  if (current === from) next = to;
  else if (from < current && to >= current) next = current - 1;
  else if (from > current && to <= current) next = current + 1;
  queue.value = items;
  currentIndex.value = next;
  if (castOutput.value === 'device') submitCastQueue();
}

function moveQueueBy(index, delta) {
  moveQueue(index, index + delta);
}

function onQueueDragStart(index, event) {
  queueDragIndex.value = index;
  try {
    event?.dataTransfer?.setData('text/plain', String(index));
    if (event?.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  } catch (error) {
    /* 部分浏览器不支持自定义拖拽数据 */
  }
}

function onQueueDragOver(index) {
  queueDragOver.value = index;
}

function onQueueDrop(index) {
  moveQueue(queueDragIndex.value, index);
  onQueueDragEnd();
}

function onQueueDragEnd() {
  queueDragIndex.value = -1;
  queueDragOver.value = -1;
}

function removeQueueItem(index) {
  if (index < 0 || index >= queue.value.length) return
  const wasCurrent = index === currentIndex.value;
  const wasPlaying = playing.value;
  queue.value.splice(index, 1);
  if (!queue.value.length) {
    currentIndex.value = -1;
    stop();
    if (castOutput.value === 'device') castControl('stop');
    toast('播放列表已清空');
    return
  }
  if (index < currentIndex.value) {
    currentIndex.value -= 1;
  } else if (wasCurrent) {
    currentIndex.value = Math.min(index, queue.value.length - 1);
    if (wasPlaying) {
      playCurrent();
    } else {
      stop();
    }
  }
  if (castOutput.value === 'device') submitCastQueue();
  toast('已从队列移除');
}

/* ------------------------------------------------------------------ 歌词（轻量整行） */
/**
 * 解析歌词为整行结构，读取 [offset:...] 元数据（毫秒，正值让歌词提前）。
 * 普通 LRC 只有行时间，不再拆分字符伪造逐字时间轴。
 */
function parseLyricLines(text, translated) {
  if (!text) return []
  let parsed = null;
  try {
    parsed = parseLrcLike(text);
  } catch {
    parsed = null;
  }
  let lines = Array.isArray(parsed?.lines) ? parsed.lines : [];
  if (!lines.length) {
    try {
      lines = parseLrc(text);
    } catch {
      lines = [];
    }
  }
  let offset = 0;
  const meta = Array.isArray(parsed?.metadata) ? parsed.metadata : [];
  for (const entry of meta) {
    if (!Array.isArray(entry)) continue
    const key = String(entry[0] || '').toLowerCase();
    if (key !== 'offset') continue
    const raw = Array.isArray(entry[1]) ? entry[1][0] : entry[1];
    const num = Number(raw);
    if (Number.isFinite(num)) offset = Math.max(-1e4, Math.min(10000, num));
  }
  const transMap = [];
  if (translated) {
    try {
      const transParsed = parseLrcLike(String(translated));
      for (const line of transParsed?.lines || []) {
        const value = (line.words || []).map((word) => word.word).join('').trim();
        if (value) transMap.push({ time: Number(line.startTime) || 0, text: value });
      }
    } catch {
      /* 翻译解析失败时只显示原文 */
    }
  }
  const result = [];
  for (const line of lines) {
    const rawStart = Number(line.startTime) || 0;
    const value = (line.words || []).map((word) => word.word).join('').trim();
    if (!value) continue
    const hit = transMap.find((item) => Math.abs(item.time - rawStart) <= 1200);
    result.push({
      startTime: Math.max(0, rawStart - offset - activeLyricOffset.value),
      endTime: 0,
      text: value,
      translated: hit ? hit.text : String(line.translatedLyric || '').trim(),
    });
  }
  // 每行结束时间用下一行开始时间，最后一行留 8 秒
  for (let i = 0; i < result.length; i += 1) {
    const next = result[i + 1];
    result[i].endTime = next
      ? Math.max(result[i].startTime + 200, next.startTime)
      : result[i].startTime + 8000;
  }
  return result
}

/** 当前歌词行：二分查找，只在一行切换时变化。 */
const activeLyricIndex = computed(() => {
  const lines = lyricLines.value;
  if (!lines.length) return -1
  const now = lyricClock.value;
  let low = 0;
  let high = lines.length - 1;
  let found = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].startTime <= now) {
      found = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return found
});

const lyricViewRef = ref(null);
// 首次定位完成前隐藏歌词轨道，避免尚未居中的一行在顶部闪一下
const lyricTrackStyle = ref({ opacity: 0 });
// 行高与位置只在歌词/容器变化时量一次：每次换行都读 offsetTop/offsetHeight
// 会强制整页重排，换行时正好让频谱/VU 顿一下
let lyricMetrics = null;

function measureLyricMetrics() {
  const host = lyricViewRef.value;
  const track = host?.firstElementChild;
  if (!host || !track) {
    lyricMetrics = null;
    return null
  }
  const hostHeight = host.clientHeight || 0;
  const lines = track.children;
  const tops = new Array(lines.length);
  const heights = new Array(lines.length);
  // 第一次读会触发一次布局，后续都是缓存读取
  for (let i = 0; i < lines.length; i++) {
    tops[i] = lines[i].offsetTop;
    heights[i] = lines[i].offsetHeight;
  }
  lyricMetrics = hostHeight ? { hostHeight, tops, heights } : null;
  return lyricMetrics
}

/** 把当前歌词行滚到容器正中间。 */
function centerActiveLyric(remeasure = false) {
  const host = lyricViewRef.value;
  if (!host) return
  if (remeasure) lyricMetrics = null;
  const metrics = lyricMetrics || measureLyricMetrics();
  if (!metrics) return
  const index = activeLyricIndex.value < 0 ? 0 : activeLyricIndex.value;
  const top = metrics.tops[index];
  const height = metrics.heights[index];
  if (top === undefined || !height) return
  const offset = metrics.hostHeight / 2 - (top + height / 2);
  lyricTrackStyle.value = { transform: `translateY(${offset.toFixed(1)}px)`, opacity: 1 };
}

function invalidateLyricMetrics() {
  lyricMetrics = null;
}

/**
 * 立刻按当前播放位置对齐歌词时钟。
 * 重进播放页、App 切后台回来时 lyricClock 可能还是 0，
 * 只靠 100ms 定时器要等一拍，画面会先闪到第一行。
 */
function syncLyricClockNow() {
  let seconds = 0;
  if (castOutput.value === 'device') {
    const extra = isCastPlaying() && !castHolding() ? (Date.now() - castProgressAt) / 1000 : 0;
    seconds = (progress.value || 0) + extra;
  } else if (nativePlaying.value) {
    seconds = progress.value || 0;
  } else {
    seconds = getExistingAudio()?.currentTime || 0;
  }
  lyricTime.value = Math.max(0, seconds);
  lyricClock.value = lyricTime.value * 1000;
  nextTick(() => centerActiveLyric(true));
}

watch(activeLyricIndex, () => {
  nextTick(centerActiveLyric);
  // 同步到系统状态栏/锁屏副标题（App 2.0.6+）
  const line = lyricLines.value[activeLyricIndex.value];
  setNativeNowPlayingExtra({ lyrics: String(line?.text || '') });
});
watch(lyricLines, () => {
  lyricTrackStyle.value = { opacity: 0 };
  nextTick(() => centerActiveLyric(true));
  // 整份时间轴只在歌词变化时传一次
  setNativeNowPlayingExtra({
    lyricLines: lyricLines.value
      .filter((line) => String(line.text || '').trim())
      .map((line) => ({ timeMs: Math.max(0, Math.round(Number(line.startTime) || 0)), text: String(line.text) })),
    lyrics: '',
  });
});
watch([npOpen, lyricsOpen], ([open, visible]) => {
  // 打开播放页时立刻对齐到当前播放位置，避免先显示第一行再跳
  if (open && visible) nextTick(() => syncLyricClockNow());
});

/**
 * 播放页常亮：打开播放页且本机正在播放时请求宿主阻止息屏，
 * 收起播放页 / 暂停 / 切到后台 / 投送到电视时立刻释放，避免无谓耗电。
 */
function syncKeepAwake() {
  const awake = npOpen.value && playing.value && !castingOutput.value
    && document.visibilityState !== 'hidden';
  setKeepScreenOn(awake);
}
watch([npOpen, playing, castingOutput], syncKeepAwake);

/** 切后台/锁屏时把进度立刻落盘，杀进程后也能尽量接近上次位置。 */
function onDocumentVisibility() {
  syncKeepAwake();
  if (document.visibilityState === 'hidden') saveProgressNow();
}

// 字号/翻译样式变化会改变行高，重新量一次再居中
watch(
  lyricStyle,
  () => {
    invalidateLyricMetrics();
    if (npOpen.value && lyricsOpen.value) nextTick(() => centerActiveLyric(true));
  },
  { deep: true },
);

// 悬浮歌词浮层：歌词行、曲目、播放状态或开关变化时推一次当前行与下一行
watch(
  [activeLyricIndex, lyricLines, lyricOverlayEnabled, lyricOverlaySupported, activePlaying, () => current.value?.id],
  () => syncLyricOverlay(),
);

// 红心状态同步到系统状态栏（App 2.0.6+ 支持 liked）
watch(isLiked, (value) => setNativeNowPlayingExtra({ liked: !!value }), { immediate: true });

// 状态栏/通知栏只显示一个「播放模式」按钮：喜欢 + 上一首 + 播放暂停 + 下一首已经占了 4 个位置，
// Android 媒体通知最多展示 5 个动作，拆成循环/随机两个的话随机会被截掉，永远只剩列表循环。
// 合并后图标随模式变化（repeat / repeat-one / shuffle），点击按 列表 → 单曲 → 随机 循环。
const PLAY_MODE_TITLES = { list: '列表循环', single: '单曲循环', shuffle: '随机播放' };
const PLAY_MODE_ICONS = { list: 'repeat', single: 'repeat-one', shuffle: 'shuffle' };
watch(playMode, () => {
  const mode = playMode.value;
  setNativeNowPlayingExtra({
    customActions: [
      {
        id: 'mode',
        title: PLAY_MODE_TITLES[mode] || PLAY_MODE_TITLES.list,
        icon: PLAY_MODE_ICONS[mode] || PLAY_MODE_ICONS.list,
        active: mode !== 'list',
      },
    ],
  });
}, { immediate: true });

// 歌词请求序号：快速切歌时只认最后一次请求，避免旧歌词覆盖新歌词导致对不上
let lyricSeq = 0;

async function loadLyrics(track) {
  const seq = ++lyricSeq;
  const trackId = String(track?.id || '');
  // 缓存放在播放模块里（模块级），最小化后组件重建也能立刻恢复上次的歌词
  const cached = cachedLyrics(trackId);
  if (cached) {
    lyricSource.value = isNeteaseTrack(track) ? '' : (cached.source_label || lyricSourceLabel(cached.source));
    lyricRawText.value = cached.lyrics;
    lyricRawTranslated.value = cached.translated;
    lyricLines.value = markRaw(parseLyricLines(cached.lyrics, cached.translated));
  } else {
    lyricLines.value = [];
    lyricSource.value = '';
    lyricRawText.value = '';
    lyricRawTranslated.value = '';
  }
  const data = await fetchLyrics(props.api, trackId, lyricSourceMode.value);
  if (seq !== lyricSeq) return
  // 这次没拿到（网易云风控/超时）时保留缓存里的歌词，不要变成「暂无歌词」
  if (!data) return
  const text = String(data.lyrics || '');
  if (!text && cached) return
  lyricSource.value = text ? (data.source_label || lyricSourceLabel(data.source)) : '';
  // 网易云在线歌曲来源已在底部标注，参数行不再重复「在线 · 网易云」
  if (isNeteaseTrack(track)) lyricSource.value = '';
  lyricRawText.value = text;
  lyricRawTranslated.value = String(data.translated || '');
  lyricLines.value = text
    ? markRaw(parseLyricLines(text, lyricRawTranslated.value))
    : [];
  if (text && !lyricLines.value.length) {
    // 解析失败时至少保留纯文本，避免整块空白
    lyricLines.value = markRaw([
      { startTime: 0, endTime: 0, text: text.trim(), translated: '' },
    ]);
  }
}

/** 按当前同步偏移重解析已有歌词，播放页点「提前/延后」立刻生效 */
function reparseLyricLines() {
  const text = lyricRawText.value;
  if (!text) return
  const lines = parseLyricLines(text, lyricRawTranslated.value);
  if (lines.length) lyricLines.value = markRaw(lines);
}

/** 歌词同步微调：正数 delta 让歌词提前，负数让歌词延后；只改当前输出（网页/投送）的值 */
function nudgeLyricOffset(deltaMs) {
  const isCast = castOutput.value === 'device';
  const target = isCast ? castLyricOffsetMs : lyricOffsetMs;
  const current = Number(target.value) || 0;
  const next = Math.max(-1e4, Math.min(10000, current + deltaMs));
  if (next === current) return
  target.value = next;
  reparseLyricLines();
  scheduleSaveLyricOffset();
}

function resetLyricOffset() {
  const isCast = castOutput.value === 'device';
  const target = isCast ? castLyricOffsetMs : lyricOffsetMs;
  if (!target.value) return
  target.value = 0;
  reparseLyricLines();
  scheduleSaveLyricOffset();
}

/** 连续点击只保存最后一次，避免每点一下都打一次配置接口 */
function scheduleSaveLyricOffset() {
  if (lyricOffsetTimer) clearTimeout(lyricOffsetTimer);
  lyricOffsetTimer = setTimeout(() => {
    const payload = castOutput.value === 'device'
      ? { cast_lyrics_offset_ms: Number(castLyricOffsetMs.value) || 0 }
      : { lyrics_offset_ms: Number(lyricOffsetMs.value) || 0 };
    client.post(props.api, '/config', payload).catch(() => {});
  }, 800);
}

const lyricOffsetLabel = computed(() => {
  const isCast = castOutput.value === 'device';
  const ms = Number(isCast ? castLyricOffsetMs.value : lyricOffsetMs.value) || 0;
  if (!ms) return '歌词同步'
  return `歌词 ${ms > 0 ? '提前' : '延后'} ${(Math.abs(ms) / 1000).toFixed(1)}s`
});

// 切换网页/投送输出后，按对应输出的偏移重排歌词，避免拿着另一边的补偿值显示
watch(castOutput, () => reparseLyricLines());

/* ------------------------------------------------------------------ 效果绘制 */
const silentFreq = new Uint8Array(2048);

let lastDrawAt = 0;
// 画布尺寸由 ResizeObserver 缓存：每帧 getBoundingClientRect 会强制同步布局，
// 叠加歌词换行/组件重渲染时就是画面周期性的那一下卡顿
let fxCssWidth = 0;
let fxCssHeight = 0;
let fxResizeObserver = null;

function ensureFxObserver() {
  if (fxResizeObserver || typeof window.ResizeObserver !== 'function') return
  fxResizeObserver = new ResizeObserver((entries) => {
    const rect = entries[0]?.contentRect;
    if (!rect) return
    fxCssWidth = rect.width || 0;
    fxCssHeight = rect.height || 0;
  });
  if (fxCanvas.value) fxResizeObserver.observe(fxCanvas.value);
}

function measureFxCanvas() {
  const canvas = fxCanvas.value;
  if (!canvas) return false
  // 观察器还没回调过（首次显示/被 v-show 隐藏）时才手动量一次
  const rect = canvas.getBoundingClientRect();
  fxCssWidth = rect.width || 0;
  fxCssHeight = rect.height || 0;
  return fxCssWidth >= 2 && fxCssHeight >= 2
}

function draw(now = 0) {
  // 播放页未打开、或当前不是频谱/VU 时不跑动画帧，避免后台白耗 CPU
  if (!npOpen.value || !fxCanvas.value || (effect.value !== 'bars' && effect.value !== 'vu')) {
    rafId = 0;
    return
  }
  // 频谱/VU 用 30fps，够顺滑又不至于占满渲染时间
  const interval = 33;
  const active = activePlaying.value;
  if (active) {
    rafId = requestAnimationFrame(draw);
  } else {
    // 暂停：等电平完全衰减到静止就停帧，不再空转重绘
    const settled = effect.value === 'vu'
      ? vuLeft < 0.002 && vuRight < 0.002
      : barLevels.every((value) => value < 0.002) && peakHolds.every((value) => value < 0.002);
    if (settled) {
      rafId = 0;
      return
    }
    rafId = requestAnimationFrame(draw);
  }
  // 匹配歌曲信息/歌词预览打开时暂停画布绘制：底层频谱不再刷新，
  // 预览窗就不会因为透出下面的动态画面而闪
  if (coverPickerOpen.value) return
  if (now - lastDrawAt < interval) return
  lastDrawAt = now;
  const canvas = fxCanvas.value;
  const width = fxCssWidth;
  const height = fxCssHeight;
  if (width < 2 || height < 2) {
    if (!measureFxCanvas()) return
  }
  const cssWidth = fxCssWidth;
  const cssHeight = fxCssHeight;
  const ctx = canvas.getContext('2d');

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pixelWidth = Math.round(cssWidth * dpr);
  const pixelHeight = Math.round(cssHeight * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  if (effect.value === 'bars') drawBars(ctx, cssWidth, cssHeight);
  else if (effect.value === 'vu') drawVu(ctx, cssWidth, cssHeight);
}

const peakHolds = new Array(ANALYZER_BANDS).fill(0);
// 柱高做一点时间平滑，避免每帧数值乱跳（真实播放器也不会这么抖）
const barLevels = new Array(ANALYZER_BANDS).fill(0);
// 柱子水平位置每帧都要用：预先复用数组，避免每帧新建临时对象
const barXs = new Float32Array(ANALYZER_BANDS);
const barWidths = new Float32Array(ANALYZER_BANDS);
// 渐变对象按绘图区和画布缓存，不用每帧创建
let barGradient = null;
let barGradientKey = '';
let barGradientCtx = null;
// 静态网格（刻度/文字）离屏缓存
let gridCanvas = null;
let gridKeyName = '';
let barsAt = 0;
// 频谱绘制帧计数：用来把首帧的离屏网格构建推迟，避免切换瞬间卡顿
let barsFrames = 0;

/** 专业频谱分析仪：对数频率轴、紫色柱、青色峰值保持、dB 与频率刻度。支持 1 / 1/3 / 1/6 倍频程。 */
function drawBars(ctx, width, height) {
  // App 原生播放拿不到本地音频：改用宿主回推的实时 FFT（App 2.0.7+）
  const nativeSpec = hostNative.value && activePlaying.value ? getNativeSpectrum() : null;
  const usingNative = !!nativeSpec?.fft;
  // 只有网页播放有本地音频，直接用主音频分析器；
  // 这里只读已建好的分析器，不在绘制帧里新建（建图会卡一帧）
  const bundle = usingNative ? null : getAnalyserBundleIfReady();
  const nowMs = performance.now();
  const frameDt = Math.min(0.1, barsAt ? (nowMs - barsAt) / 1000 : 0.016);
  barsAt = nowMs;
  let data = silentFreq;
  if (activePlaying.value) {
    data = null;
    if (usingNative) {
      // 原生 fft 已经是 0~255 的归一化幅值，直接当分析器数据用
      data = nativeSpec.fft;
    } else if (bundle?.analyser && bundle?.freqData) {
      bundle.analyser.getByteFrequencyData(bundle.freqData);
      // 分析器长时间全 0（上下文被挂起/没有音源）时让柱子自然衰减
      let peak = 0;
      for (let i = 0; i < bundle.freqData.length; i++) peak = Math.max(peak, bundle.freqData[i]);
      if (peak > 2) data = bundle.freqData;
    }
    // 网页播放没有分析数据只可能是加载中或静音：让柱子自然衰减，
    // 不要塞一段和当前歌曲无关的合成曲线，否则切歌瞬间会乱跳
    if (!data) data = silentFreq;
  } else {
    // 暂停：不硬清零，目标为 0，交给下面的平滑快速回落（约 0.3 秒归零后停帧）
    data = silentFreq;
  }
  // 原生 fft 按 44.1kHz、0~Nyquist 线性分频，与宿主约定一致
  const sampleRate = usingNative ? 44100 : bundle?.ctx ? bundle.ctx.sampleRate : 44100;
  const binHz = (sampleRate / 2) / (data || silentFreq).length;
  const padLeft = width < 320 ? 22 : 28;
  const padRight = 8;
  const padTop = 6;
  const padBottom = 16;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;
  const minFreq = 20;
  const maxFreq = 20000;
  const logMin = Math.log10(minFreq);
  const logSpan = Math.log10(maxFreq) - logMin;
  const xOf = (freq) =>
    padLeft + (Math.log10(Math.max(minFreq, Math.min(maxFreq, freq))) - logMin) / logSpan * plotWidth;

  // 网格与刻度是静态内容，但 fillText/stroke 在手机上非常贵（每帧近 20 次文字绘制），
  // 这里按尺寸缓存成离屏图层，每帧只 drawImage 一次。
  const gridKey = `${width}x${height}`;
  barsFrames += 1;
  // 首次切换（或尺寸变化）时新建离屏大画布并画近 20 次文字要几十毫秒，
  // 和建图叠在同一帧就是「点频谱卡一下」；这里第一帧先空着，第二帧再构建。
  if ((!gridCanvas || gridKeyName !== gridKey) && barsFrames > 2) {
    const layer = document.createElement('canvas');
    const layerScale = Math.min(2, window.devicePixelRatio || 1);
    layer.width = Math.round(width * layerScale);
    layer.height = Math.round(height * layerScale);
    const g = layer.getContext('2d');
    const scale = layerScale;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.lineWidth = 1;
    g.font = width < 320 ? '8px system-ui, sans-serif' : '9px system-ui, sans-serif';
    g.strokeStyle = 'rgba(255,255,255,.08)';
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let db = 0; db >= -60; db -= 15) {
      const y = padTop + (-db / 60) * plotHeight;
      g.beginPath();
      g.moveTo(padLeft, y);
      g.lineTo(width - padRight, y);
      g.stroke();
      g.textAlign = 'right';
      g.fillText(`${db}`, padLeft - 4, y + 3);
    }
    const freqTicks = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
    g.textAlign = 'center';
    for (const freq of freqTicks) {
      const x = xOf(freq);
      g.beginPath();
      g.moveTo(x, padTop);
      g.lineTo(x, padTop + plotHeight);
      g.stroke();
      g.fillText(freq >= 1000 ? `${freq / 1000}k` : `${freq}`, x, height - 6);
    }
    g.textAlign = 'right';
    g.fillStyle = 'rgba(255,255,255,.28)';
    g.fillText('L+R', width - padRight, padTop + 9);
    gridCanvas = layer;
    gridKeyName = gridKey;
  }
  if (gridCanvas) ctx.drawImage(gridCanvas, 0, 0, width, height);

  // 按所选倍频程分频带
  const step = spectrumMode.value === '1' ? 1 : spectrumMode.value === '1/3' ? 1 / 3 : 1 / 6;
  const bandCount = Math.min(ANALYZER_BANDS, Math.round(10 / step));
  // 分析器把 dB 压进 0~255 的窗口，这里换算回 dBFS 做绝对量显示
  const analyserMinDb = bundle?.analyser?.minDecibels ?? -90;
  const analyserDbSpan = (bundle?.analyser?.maxDecibels ?? -10) - analyserMinDb;
  // 渐变只随绘图区高度变化，缓存起来避免每帧创建
  const gradientKey = `${padTop}:${plotHeight}`;
  if (!barGradient || barGradientCtx !== ctx || barGradientKey !== gradientKey) {
    barGradient = ctx.createLinearGradient(0, padTop, 0, padTop + plotHeight);
    barGradient.addColorStop(0, '#c084fc');
    barGradient.addColorStop(1, 'rgba(139, 92, 246, 0.45)');
    barGradientKey = gradientKey;
    barGradientCtx = ctx;
  }
  ctx.fillStyle = barGradient;
  // App 原生 fft 不是线性 0~Nyquist 数组：宿主把 1024 点复数 FFT 按 bin 1..511
  // 做「对数分频」重采样成 bands 段。这里按同样的公式反算显示频段对应的段索引，
  // 否则低频会一直读到同一批 bass 段，整排柱子变成一条直线。
  const NATIVE_BIN_HZ = 44100 / 1024;
  const NATIVE_LOG_BINS = Math.log(511);
  const nativeBandOf = (freq) => {
    const t = Math.log(Math.max(0, freq) / NATIVE_BIN_HZ + 1) / NATIVE_LOG_BINS;
    return Math.max(0, Math.min(data.length - 1, Math.round(t * (data.length - 1))))
  };
  for (let i = 0; i < bandCount; i++) {
    const low = 25 * Math.pow(2, i * step);
    const high = 25 * Math.pow(2, (i + 1) * step);
    let target = 0;
    const startBin = usingNative
      ? nativeBandOf(low)
      : Math.max(0, Math.floor(low / binHz));
    const endBin = usingNative
      ? Math.max(nativeBandOf(low), nativeBandOf(high))
      : Math.min(data.length - 1, Math.max(startBin, Math.ceil(high / binHz)));
    // 用平均值而不是单点最大值：低频能量集中，取 max 会让 50Hz 整首都是满格
    let sum = 0;
    let peak = 0;
    let count = 0;
    for (let b = startBin; b <= endBin; b++) {
      const value = data[b] || 0;
      sum += value;
      peak = Math.max(peak, value);
      count += 1;
    }
    const avg = count ? sum / count : 0;
    // 峰值和均值混合：瞬态更明显，又不至于低频整首满格
    const rawValue = (avg * 0.5 + peak * 0.5) / 255;
    if (rawValue > 0.015) {
      if (usingNative) {
        // 宿主的 dB 是相对幅度 128 的，不是 dBFS，整体比标准分析器“热”约 25dB。
        // 先减掉这个标定差，再按和电脑端接近的 -60~-14dB 窗口映射，起伏才一致；
        // 高频再加 -1.2dB/倍频程缓降（宿主每个 band 取 bin 峰值，高频段天然偏高）。
        const db = rawValue * 42 - 42 - 25;
        const tiltDb = -1.2 * Math.log2(Math.sqrt(low * high) / 250);
        target = Math.min(0.92, Math.max(0, (db + tiltDb + 60) / 46));
      } else {
        // 绝对 dBFS 映射：不再拿每个频段自己的历史峰值做归一化。
        // 之前高潮时每段都“等于自己的峰值”，整排会被压成一条 0.72 的平线。
        const db = analyserMinDb + rawValue * analyserDbSpan;
        // 音乐能量天然从低频往高频下滑，只补固定斜率（约 2.5dB/倍频程）把高频抬起来，
        // 相对细节全部保留；倾斜按 250Hz 为 0 计算。-60~-14dB 映射到 0~1
        const tilt = 2.5 * Math.log2(Math.sqrt(low * high) / 250);
        target = Math.min(1, Math.max(0, (db + tilt + 60) / 46));
      }
    }
    // 快起慢落：按时间归一化，手机上偶发掉帧时也不会看起来一顿一顿。
    // 原生频谱 50ms 才推一帧，起落比网页放慢，避免每帧直接跳到新值显得“闪”。
    const riseBase = usingNative ? 0.28 : 0.65;
    const fallBase = usingNative ? 0.12 : 0.2;
    const rise = 1 - Math.pow(1 - riseBase, frameDt * 60);
    const fall = activePlaying.value
      ? 1 - Math.pow(1 - fallBase, frameDt * 60)
      : Math.min(1, frameDt * 12);
    barLevels[i] += (target - barLevels[i]) * (target > barLevels[i] ? rise : fall);
    const level = barLevels[i];
    const x1 = xOf(low);
    const x2 = xOf(high);
    const barWidth = Math.max(1, x2 - x1 - 1);
    barXs[i] = x1;
    barWidths[i] = barWidth;
    const barHeight = Math.max(0, level * plotHeight);
    // 峰值线下落约 0.45/秒：比原来快 3 倍，不会一条线挂在顶上好几秒
    peakHolds[i] = Math.max(level, peakHolds[i] - 0.45 * frameDt);
    if (barHeight >= 0.5) ctx.fillRect(x1, padTop + plotHeight - barHeight, barWidth, barHeight);
  }
  // 峰值线统一换一次颜色再画，减少每根柱子来回切换 fillStyle
  ctx.fillStyle = '#22d3ee';
  for (let i = 0; i < bandCount; i++) {
    if (peakHolds[i] < 0.002) continue
    const peakY = padTop + plotHeight - peakHolds[i] * plotHeight;
    ctx.fillRect(barXs[i], peakY, barWidths[i], 1.5);
  }
}

function readChannelLevel(channel, data) {
  if (!channel || !data) return 0
  channel.getByteTimeDomainData(data);
  let sum = 0;
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const value = (data[i] - 128) / 128;
    const abs = Math.abs(value);
    if (abs > peak) peak = abs;
    sum += value * value;
  }
  const rms = Math.sqrt(sum / data.length);
  // 绝对值标定：0dBFS 才到满格；峰值只比 RMS 多算 12dB，保留鼓点的起针感，
  // 普通副歌大约落在 0 VU 附近，+1/+2/+3 只留给真正的过载
  if (rms <= 1e-4 && peak <= 1e-4) return 0
  const rmsDb = 20 * Math.log10(Math.max(rms, 1e-4));
  const peakDb = 20 * Math.log10(Math.max(peak, 1e-4));
  const db = Math.max(rmsDb, peakDb - 12);
  return Math.min(1, Math.max(0, (db + 42) / 42))
}

/** 左右声道 VU 表：支持横条 / 方形 / 圆表三种款式。 */
function drawVu(ctx, width, height) {
  const t = performance.now() / 1000;
  let left;
  let right;
  if (!activePlaying.value) {
    // 暂停时 VU 表归零，不摆动
    left = 0;
    right = 0;
  } else {
    // App 原生播放用宿主回推的双声道电平（App 2.0.7+，0~1）
    const nativeSpec = hostNative.value ? getNativeSpectrum() : null;
    if (nativeSpec) {
      left = nativeSpec.left;
      right = nativeSpec.right;
    } else {
      // 只有网页播放有本地音频，直接读主分析器的左右声道（同样只读已建好的）
      const bundle = getAnalyserBundleIfReady();
      if (bundle) {
        left = readChannelLevel(bundle.leftAnalyser, bundle.leftTimeData);
        right = readChannelLevel(bundle.rightAnalyser, bundle.rightTimeData);
      } else {
        left = 0;
        right = 0;
      }
    }
    // 网页播放取不到电平说明正在加载或静音，直接交给弹簧回落，不做假动作
  }
  // 真表的物理感：二阶弹簧，指针有惯性、会轻微过冲，起针快回落也不拖泥带水
  const dt = Math.min(0.05, vuAt ? t - vuAt : 0.016);
  vuAt = t;
  const spring = (pos, vel, target) => {
    const accel = (target - pos) * 260 - vel * 22;
    let nextVel = vel + accel * dt;
    let nextPos = pos + nextVel * dt;
    if (nextPos <= 0) {
      return [0, 0]
    }
    if (nextPos >= 1) {
      return [1, 0]
    }
    return [nextPos, nextVel]
  }
  ;[vuLeft, vuVelLeft] = spring(vuLeft, vuVelLeft, left)
  ;[vuRight, vuVelRight] = spring(vuRight, vuVelRight, right);
  if (vuStyle.value === 'square') {
    drawVuSquares(ctx, width, height, vuLeft, vuRight);
    return
  }
  if (vuStyle.value === 'round') {
    drawVuRounds(ctx, width, height, vuLeft, vuRight);
    return
  }
  drawVuBars(ctx, width, height, vuLeft, vuRight);
}

/** 表下方的声道文字（左声道 / 右声道） */
function drawChannelLabel(ctx, cx, y, text, size) {
  ctx.save();
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillText(text, cx, y);
  ctx.restore();
}

function drawVuBars(ctx, width, height, left, right) {
  // 手机上舞台更宽，表可以画大一些；电脑端保持原来的高度
  const compact = width < 420;
  const meterWidth = width * (compact ? 0.46 : 0.42);
  const meterHeight = height * (compact ? 0.58 : 0.34);
  const gap = width * (compact ? 0.04 : 0.05);
  const top = height / 2 - meterHeight / 2;
  const leftX = width / 2 - meterWidth - gap / 2;
  const rightX = width / 2 + gap / 2;
  drawVuMeter(ctx, leftX, top, meterWidth, meterHeight, left);
  drawVuMeter(ctx, rightX, top, meterWidth, meterHeight, right);
  const size = Math.max(9, Math.min(13, width * 0.03));
  const labelY = Math.min(height - 4, top + meterHeight + size + 4);
  drawChannelLabel(ctx, leftX + meterWidth / 2, labelY, '左声道', size);
  drawChannelLabel(ctx, rightX + meterWidth / 2, labelY, '右声道', size);
}

function drawVuSquares(ctx, width, height, left, right) {
  const compact = width < 420;
  const size = Math.min(width * (compact ? 0.45 : 0.44), height * (compact ? 0.8 : 0.56));
  const gap = width * 0.04;
  const top = height / 2 - size / 2;
  const leftX = width / 2 - size - gap / 2;
  const rightX = width / 2 + gap / 2;
  drawSquareMeter(ctx, leftX, top, size, left);
  drawSquareMeter(ctx, rightX, top, size, right);
  const fontSize = Math.max(9, Math.min(12, size * 0.1));
  const labelY = Math.min(height - 3, top + size + fontSize + 3);
  drawChannelLabel(ctx, leftX + size / 2, labelY, '左声道', fontSize);
  drawChannelLabel(ctx, rightX + size / 2, labelY, '右声道', fontSize);
}

function drawVuRounds(ctx, width, height, left, right) {
  const compact = width < 420;
  const size = Math.min(width * (compact ? 0.43 : 0.42), height * (compact ? 0.8 : 0.54));
  const gap = width * 0.05;
  const top = height / 2 - size / 2;
  const leftX = width / 2 - size - gap / 2;
  const rightX = width / 2 + gap / 2;
  drawRoundMeter(ctx, leftX, top, size, left);
  drawRoundMeter(ctx, rightX, top, size, right);
  const fontSize = Math.max(9, Math.min(12, size * 0.1));
  const labelY = Math.min(height - 3, top + size + fontSize + 3);
  drawChannelLabel(ctx, leftX + size / 2, labelY, '左声道', fontSize);
  drawChannelLabel(ctx, rightX + size / 2, labelY, '右声道', fontSize);
}

/** 复用的老式表盘刻度：弧线、红色过载区、数字与指针。 */
function drawAnalogScale(ctx, cx, cy, radius, level, options = {}) {
  const {
    startAngle = Math.PI * 1.16,
    endAngle = Math.PI * 1.84,
    fontSize = Math.max(6, radius * 0.12),
    showPercent = true,
    showVu = false,
    vuY = 0.5,
  } = options;
  const ticks = [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3];
  const overIndex = ticks.indexOf(1);

  ctx.strokeStyle = 'rgba(45, 28, 6, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.stroke();
  const overStart = startAngle + (endAngle - startAngle) * (overIndex / (ticks.length - 1));
  ctx.strokeStyle = '#c0261f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, overStart, endAngle);
  ctx.stroke();

  const labelSize = Math.max(5.5, fontSize * 0.72);
  ctx.font = `${labelSize}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ticks.forEach((tick, index) => {
    const ratio = index / (ticks.length - 1);
    const angle = startAngle + (endAngle - startAngle) * ratio;
    const major = index === 0 || index === 3 || index === 7 || index === 10;
    const inner = radius - (major ? 8 : 4);
    ctx.strokeStyle = tick > 0 ? '#c0261f' : 'rgba(45, 28, 6, 0.9)';
    ctx.lineWidth = major ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.stroke();
    ctx.fillStyle = tick > 0 ? '#b5241d' : '#3a2607';
    ctx.fillText(
      String(tick),
      cx + Math.cos(angle) * (radius + labelSize * 1.15),
      cy + Math.sin(angle) * (radius + labelSize * 1.15) + labelSize * 0.36,
    );
  });

  if (showPercent) {
    ctx.font = `${labelSize * 0.8}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(55, 35, 8, 0.72)'
    ;[20, 40, 60, 80, 100].forEach((percent, index) => {
      const ratio = (index + 1) / 6;
      const angle = startAngle + (endAngle - startAngle) * ratio;
      ctx.fillText(
        String(percent),
        cx + Math.cos(angle) * (radius - labelSize * 1.8),
        cy + Math.sin(angle) * (radius - labelSize * 1.8) + labelSize * 0.3,
      );
    });
  }
  if (showVu) {
    ctx.fillStyle = 'rgba(60, 40, 10, 0.85)';
    ctx.font = `bold ${Math.max(8, radius * 0.2)}px system-ui, sans-serif`;
    ctx.fillText('VU', cx, cy - radius * vuY);
  }

  const needleAngle = startAngle + (endAngle - startAngle) * Math.min(1, level);
  ctx.strokeStyle = '#241505';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleAngle) * (radius - 4), cy + Math.sin(needleAngle) * (radius - 4));
  ctx.stroke();
  ctx.fillStyle = '#2b1a06';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2.5, radius * 0.06), 0, Math.PI * 2);
  ctx.fill();
}

/** 方形复古表：黑色外壳 + 米黄表盘。 */
function drawSquareMeter(ctx, x, y, size, level) {
  roundRectPath(ctx, x, y, size, size, size * 0.1);
  ctx.fillStyle = '#1b1b1b';
  ctx.fill();
  const inset = size * 0.08;
  const faceX = x + inset;
  const faceY = y + inset * 0.85;
  const faceWidth = size - inset * 2;
  const faceHeight = size - inset * 2.1;
  const background = ctx.createLinearGradient(0, faceY, 0, faceY + faceHeight);
  background.addColorStop(0, '#f3d9a0');
  background.addColorStop(1, '#e3b45a');
  roundRectPath(ctx, faceX, faceY, faceWidth, faceHeight, size * 0.05);
  ctx.fillStyle = background;
  ctx.fill();
  const cx = faceX + faceWidth / 2;
  const cy = faceY + faceHeight * 0.98;
  const radius = Math.min(faceWidth * 0.36, faceHeight * 0.62);
  drawAnalogScale(ctx, cx, cy, radius, level, {
    fontSize: Math.max(5.5, size * 0.048),
    showPercent: false,
    showVu: true,
    vuY: 0.45,
  });
  // 底部螺丝装饰
  ctx.fillStyle = 'rgba(40, 40, 40, 0.9)';
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size * 0.9, size * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 160, 160, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + size / 2 - size * 0.02, y + size * 0.9);
  ctx.lineTo(x + size / 2 + size * 0.02, y + size * 0.9);
  ctx.stroke();
}

/** 圆形复古表：深色外圈 + 琥珀表盘。 */
function drawRoundMeter(ctx, x, y, size, level) {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const outer = size / 2;
  ctx.fillStyle = '#141414';
  ctx.beginPath();
  ctx.arc(cx, cy, outer, 0, Math.PI * 2);
  ctx.fill();
  const face = outer * 0.86;
  const background = ctx.createRadialGradient(cx, cy - face * 0.25, face * 0.1, cx, cy, face);
  background.addColorStop(0, '#ffe08a');
  background.addColorStop(0.7, '#f0b93f');
  background.addColorStop(1, '#d99a2b');
  ctx.fillStyle = background;
  ctx.beginPath();
  ctx.arc(cx, cy, face, 0, Math.PI * 2);
  ctx.fill();
  const scaleCx = cx;
  const scaleCy = cy + face * 0.35;
  const radius = face * 0.62;
  drawAnalogScale(ctx, scaleCx, scaleCy, radius, level, {
    startAngle: Math.PI * 1.02,
    endAngle: Math.PI * 1.98,
    fontSize: Math.max(5.5, size * 0.045),
    showPercent: false,
    showVu: true,
    vuY: 0.62,
  });
}

function roundRectPath(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
    return
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawVuMeter(ctx, x, y, width, height, level) {
  // 琥珀色背光表盘
  const background = ctx.createLinearGradient(0, y, 0, y + height);
  background.addColorStop(0, '#f7d98c');
  background.addColorStop(0.55, '#f1bd46');
  background.addColorStop(1, '#d99a2b');
  roundRectPath(ctx, x, y, width, height, Math.min(width, height) * 0.08);
  ctx.fillStyle = background;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 45, 10, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const cx = x + width / 2;
  const cy = y + height * 0.96;
  const radius = Math.min(width * 0.4, height * 0.58);
  const start = Math.PI * 1.16;
  const end = Math.PI * 1.84;
  const ticks = [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3];
  const overIndex = ticks.indexOf(1);

  // 刻度弧
  ctx.strokeStyle = 'rgba(45, 28, 6, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, start, end);
  ctx.stroke();
  // 红色过载弧
  const overStart = start + (end - start) * (overIndex / (ticks.length - 1));
  ctx.strokeStyle = '#c0261f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, overStart, end);
  ctx.stroke();

  // 刻度线与数字
  const fontSize = Math.max(6.5, width * 0.052);
  ctx.font = `${fontSize}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ticks.forEach((tick, index) => {
    const ratio = index / (ticks.length - 1);
    const angle = start + (end - start) * ratio;
    const major = index === 0 || index === 3 || index === 7 || index === 10;
    const inner = radius - (major ? 8 : 4);
    ctx.strokeStyle = tick > 0 ? '#c0261f' : 'rgba(45, 28, 6, 0.9)';
    ctx.lineWidth = major ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.stroke();
    ctx.fillStyle = tick > 0 ? '#b5241d' : '#3a2607';
    const labelX = cx + Math.cos(angle) * (radius + fontSize * 1.15);
    const labelY = cy + Math.sin(angle) * (radius + fontSize * 1.15) + fontSize * 0.36;
    ctx.fillText(String(tick), labelX, labelY);
  });

  // 百分比小刻度（20/40/60/80/100）
  ctx.font = `${fontSize * 0.72}px system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(55, 35, 8, 0.72)'
  ;[20, 40, 60, 80, 100].forEach((percent, index) => {
    const ratio = (index + 1) / 6;
    const angle = start + (end - start) * ratio;
    const labelX = cx + Math.cos(angle) * (radius - fontSize * 1.6);
    const labelY = cy + Math.sin(angle) * (radius - fontSize * 1.6) + fontSize * 0.3;
    ctx.fillText(String(percent), labelX, labelY);
  });

  // VU 字样
  ctx.fillStyle = 'rgba(60, 40, 10, 0.85)';
  ctx.font = `bold ${Math.max(9, width * 0.085)}px system-ui, sans-serif`;
  ctx.fillText('VU', cx, cy - radius * 0.5);

  // 指针
  const needleAngle = start + (end - start) * Math.min(1, level);
  ctx.strokeStyle = '#241505';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleAngle) * (radius - 4), cy + Math.sin(needleAngle) * (radius - 4));
  ctx.stroke();
  ctx.fillStyle = '#2b1a06';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2.5, width * 0.018), 0, Math.PI * 2);
  ctx.fill();
}

/* ------------------------------------------------------------------ 工具 */
function toast(message) {
  toastText.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastText.value = ''), 2000);
}

function hideImg(event) {
  event.target.style.display = 'none';
}

function fmt(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const value = Math.floor(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
}

function formatQuality(track) {
  if (!track) return ''
  const parts = [];
  if (track.codec) parts.push(String(track.codec).toUpperCase());
  if (track.bit_depth) parts.push(`${track.bit_depth}bit`);
  if (track.sample_rate) parts.push(`${Math.round(track.sample_rate / 100) / 10}kHz`);
  return parts.join(' / ')
}

/** App 原生播放时确保频谱采集已开启；首次会请求麦克风权限（Android 必需）。 */
async function ensureNativeSpectrum() {
  if (await activateNativeSpectrum()) return true
  const granted = await requestMicrophoneAccess();
  if (!granted) {
    toast('需要允许麦克风权限才能显示频谱');
    return false
  }
  if (await activateNativeSpectrum()) return true
  toast('当前设备暂不支持实时频谱');
  return false
}

async function chooseEffect(value) {
  // 投送或 App 不支持原生频谱时，频谱与 VU 不可用，只保留黑胶与简约
  if (spectrumUnavailable.value && (value === 'bars' || value === 'vu')) return
  if (value === 'bars' || value === 'vu') {
    if (nativePlaying.value) {
      // App 原生播放没有本地音频，得靠宿主的实时频谱；未激活时先申请权限再开
      if (!nativeSpectrumActive.value && !(await ensureNativeSpectrum())) return
    }
    if (effect.value === value) {
      stylePanelOpen.value = !stylePanelOpen.value;
      return
    }
    effect.value = value;
    stylePanelOpen.value = true;
    // 网页播放首次切到频谱/VU 时才建图：新建 AudioContext + createMediaElementSource
    // 都是同步重活，放在点击那一帧会明显「卡一下」。先让界面切过去，隔两帧再建图。
    if (!nativePlaying.value) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (effect.value !== 'bars' && effect.value !== 'vu') return
        warmUpAnalyser();
      }));
    }
    return
  }
  effect.value = value;
  stylePanelOpen.value = false;
}

function pickVuStyle(value) {
  vuStyle.value = value;
  stylePanelOpen.value = false;
}

function pickSpectrum(value) {
  spectrumMode.value = value;
  // 段数变了，旧段位的电平不会再被更新，统一清零避免暂停后停不下来
  peakHolds.fill(0);
  barLevels.fill(0);
  stylePanelOpen.value = false;
}

function openNowPlaying() {
  if (!current.value) return
  npOpen.value = true;
  // 不在这里创建 Web Audio 图：createMediaElementSource 会把声音从直出切到 Web Audio，
  // 切换瞬间会断音一下（就是「进播放页咔一下」）。默认的唱片/封面效果用不到分析器，
  // 等用户真的切到频谱/VU 时再建。
  if (nativePlaying.value) return
}

/** 手机播放页精简：收起舞台、歌名、歌词和参数排，只留进度与上一首/播放/下一首。 */
function toggleNpCompact() {
  npCompact.value = !npCompact.value;
  invalidateLyricMetrics();
  try {
    localStorage.setItem(NP_COMPACT_KEY, npCompact.value ? '1' : '0');
  } catch {
    /* 忽略 */
  }
}

/** 停止并清空当前播放内容，回到未播放状态。 */
function clearCurrent() {
  // 无条件通知后端切回网页并清空投送会话队列，避免退出/重进后旧歌被恢复
  client.post(props.api, '/cast/output', { target: 'web', clear: true }).catch(() => {});
  castOutput.value = 'web';
  castDevice.value = null;
  resetCastState();
  npOpen.value = false;
  queue.value = [];
  currentIndex.value = -1;
  lyricTime.value = 0;
  stop();
  clearPlaybackState();
  dismissMiniBar();
  hideFloatingLyrics();
  toast('已停止播放');
}

function loadSideCollapsed(key = 'mp_bar_extras_collapsed') {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

/** 手机竖屏的侧边参数面板收起/展开。 */
function toggleSidePlayer() {
  sideCollapsed.value = !sideCollapsed.value;
  try {
    localStorage.setItem(SIDE_COLLAPSE_KEY, sideCollapsed.value ? '1' : '0');
  } catch {
    /* 忽略 */
  }
}

/** 手机侧边栏收起时，点封面先展开而不是直接进播放页。 */
function onPlayerLeftClick() {
  openNowPlaying();
}

function cyclePlayMode() {
  const order = ['list', 'single', 'shuffle'];
  playMode.value = order[(order.indexOf(playMode.value) + 1) % order.length];
  try {
    localStorage.setItem('mp_play_mode', playMode.value);
  } catch {
    /* 忽略 */
  }
  if (castOutput.value === 'device') castControl('mode', playMode.value);
  toast(playModeTitle.value);
}

function toggleFxMenu() {
  fxMenuOpen.value = !fxMenuOpen.value;
  if (fxMenuOpen.value) stylePanelOpen.value = false;
}

function selectEffect(value) {
  fxMenuOpen.value = false;
  chooseEffect(value);
}

function closeFloatingMenus() {
  fxMenuOpen.value = false;
  trackMenuOpen.value = false;
  barCastOpen.value = false;
  qualityMenuOpen.value = false;
  if (volOpen.value) closeVolumeNow();
  if (volOpenNp.value) closeVolumeNpNow();
}

async function toggleTrackMenu(track, event, origin = 'list') {
  if (!track) return
  if (trackMenuOpen.value && trackMenuTrack.value?.id === track.id) {
    trackMenuOpen.value = false;
    return
  }
  trackMenuTrack.value = track;
  trackMenuOrigin.value = origin;
  trackMenuReady.value = false;
  trackMenuOpen.value = true;
  // 先渲染再量真实宽高：播放页菜单项少，不能按固定高度算位置
  await nextTick();
  const rect = event?.currentTarget?.getBoundingClientRect?.();
  const rootRect = rootRef.value?.getBoundingClientRect?.() || {
    left: 0,
    top: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  };
  const menuRect = trackMenuRef.value?.getBoundingClientRect?.();
  const width = menuRect?.width || 190;
  const height = menuRect?.height || 120;
  const insetText = rootRef.value ? getComputedStyle(rootRef.value).getPropertyValue('--mp-bottom-inset') : '0';
  const bottomInset = Number.parseFloat(insetText || '0') || 0;
  const viewportHeight = window.visualViewport?.height || window.innerHeight;
  const visibleBottom = Math.min(rootRect.top + rootRect.height - bottomInset, viewportHeight) - rootRect.top - 8;
  let x = rect ? rect.right - rootRect.left - width : rootRect.width - width - 16;
  let y = rect ? rect.bottom - rootRect.top + 6 : 120;
  // 下方空间不足时向上展开，避免被播放条 / MP 底部导航挡住
  if (rect && y + height > visibleBottom) {
    y = rect.top - rootRect.top - height - 6;
  }
  x = Math.max(8, Math.min(rootRect.width - width - 8, x));
  y = Math.max(8, Math.min(Math.max(8, visibleBottom - height), y));
  trackMenuPos.value = { x, y };
  trackMenuReady.value = true;
}

function addToNext() {
  const track = trackMenuTrack.value;
  if (!track) return
  if (!queue.value.length) {
    addTrackToQueue(track, 'end');
    trackMenuOpen.value = false;
    return
  }
  queue.value.splice(currentIndex.value + 1, 0, track);
  if (castOutput.value === 'device') submitCastQueue();
  toast('已添加到下一首播放');
  trackMenuOpen.value = false;
}

/** 菜单里追加到播放列表末尾 */
function appendMenuTrack() {
  const track = trackMenuTrack.value;
  if (!track) return
  addTrackToQueue(track, 'end');
  trackMenuOpen.value = false;
}

function openTrackDetail() {
  trackDetailOpen.value = true;
  trackMenuOpen.value = false;
}

/* ------------------------------------------------------------------ 调音（均衡器） */
function applyEqNow() {
  applyEqualizerSettings({
    enabled: eqEnabled.value,
    bands: eqBands.value,
    gains: eqGains.value,
    preamp: eqPreamp.value,
    auto: eqAuto.value,
  });
}

async function loadEqState() {
  try {
    const data = await client.get(props.api, '/eq');
    eqPresets.value = Array.isArray(data.presets) ? data.presets : [];
    eqActiveId.value = String(data.active_id || '');
    eqEnabled.value = !!data.enabled;
    eqAuto.value = data.auto_preamp !== false;
    const active = eqPresets.value.find((item) => item.id === eqActiveId.value);
    if (active) {
      eqName.value = active.name;
      eqBands.value = normalizeBands(active.bands);
      eqGains.value = (active.gains || []).slice();
      eqPreamp.value = Number(active.preamp) || 0;
    }
    applyEqNow();
  } catch {
    /* 读取失败时保持当前设置 */
  }
}

function openEqualizer() {
  trackMenuOpen.value = false;
  if (castOutput.value === 'device') {
    toast('投送到设备时无法调音，请先切回网页播放');
    return
  }
  // App 原生播放链路插不进 Web Audio，调音在 App 里不可用
  if (nativePlaying.value) {
    toast('App 内为原生播放，暂不支持调音');
    return
  }
  eqOpen.value = true;
  loadEqState();
}

function selectEqPreset(preset) {
  if (!preset) return
  eqActiveId.value = preset.id;
  eqName.value = preset.name;
  eqBands.value = normalizeBands(preset.bands);
  eqGains.value = (preset.gains || []).slice();
  eqPreamp.value = Number(preset.preamp) || 0;
  applyEqNow();
}

function setEqBandCount(count) {
  eqBands.value = normalizeBands(count);
  eqGains.value = flatGains(eqBands.value);
  applyEqNow();
}

function onEqGain(index, raw) {
  const value = Math.max(-MAX_GAIN, Math.min(MAX_GAIN, Number(raw) || 0));
  const next = eqGains.value.slice();
  next[index] = Math.round(value * 10) / 10;
  eqGains.value = next;
  applyEqNow();
}

function resetEqGains() {
  eqGains.value = flatGains(eqBands.value);
  applyEqNow();
}

function toggleEqEnabled() {
  eqEnabled.value = !eqEnabled.value;
  applyEqNow();
  saveEqState();
}

function toggleEqAuto() {
  eqAuto.value = !eqAuto.value;
  applyEqNow();
  saveEqState();
}

function newEqId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

function collectEqPreset(id, name) {
  return {
    id,
    name: (name || '').trim() || '未命名预设',
    bands: eqBands.value,
    gains: eqGains.value.slice(),
    preamp: eqPreamp.value,
  }
}

async function saveEqState() {
  eqBusy.value = true;
  try {
    const data = await client.post(props.api, '/eq', {
      presets: eqPresets.value,
      active_id: eqActiveId.value,
      enabled: eqEnabled.value,
      auto_preamp: eqAuto.value,
    });
    eqPresets.value = Array.isArray(data.presets) ? data.presets : eqPresets.value;
    eqActiveId.value = String(data.active_id || '');
    toast('调音设置已保存');
  } catch (error) {
    toast(error.message || '保存失败');
  } finally {
    eqBusy.value = false;
  }
}

async function saveEqPreset() {
  const id = eqActiveId.value || newEqId();
  const preset = collectEqPreset(id, eqName.value);
  const exists = eqPresets.value.some((item) => item.id === id);
  eqPresets.value = exists
    ? eqPresets.value.map((item) => (item.id === id ? preset : item))
    : [...eqPresets.value, preset];
  eqActiveId.value = id;
  eqName.value = preset.name;
  await saveEqState();
}

async function saveEqAsNew() {
  const preset = collectEqPreset(newEqId(), `${eqName.value.trim() || '我的调音'} 副本`);
  eqPresets.value = [...eqPresets.value, preset];
  eqActiveId.value = preset.id;
  eqName.value = preset.name;
  await saveEqState();
}

async function deleteEqPreset() {
  if (!eqActiveId.value) return
  eqPresets.value = eqPresets.value.filter((item) => item.id !== eqActiveId.value);
  eqActiveId.value = '';
  eqName.value = '';
  await saveEqState();
}

/* ------------------------------------------------------------------ 手动插入 */
function openInsert() {
  insertOpen.value = true;
  insertQuery.value = '';
  insertResults.value = [];
}

async function searchInsert() {
  const keyword = insertQuery.value.trim();
  if (!keyword) {
    insertResults.value = [];
    return
  }
  insertLoading.value = true;
  try {
    const data = await client.get(props.api, '/search', { q: keyword, limit: 40 });
    insertResults.value = data.items || [];
  } catch (error) {
    insertResults.value = [];
    toast(error.message || '搜索失败');
  } finally {
    insertLoading.value = false;
  }
}

function insertTrack(track) {
  if (!track?.id) return
  if (!queue.value.length) {
    queue.value = [track];
    currentIndex.value = 0;
    playCurrent();
  } else {
    queue.value.push(track);
    if (castOutput.value === 'device') submitCastQueue();
    toast(`已添加到播放列表（第 ${queue.value.length} 首）`);
  }
  insertOpen.value = false;
}

/** 最小化：收起插件弹窗，把播放控制留在右下角悬浮条。 */
/** 最小化到 App 悬浮胶囊（2.0.6+）：WebView 保留、原生音频不停。 */
function capsulePayload() {
  const track = current.value;
  const playingNow = activePlaying.value;
  return {
    pluginName: '音乐',
    title: track ? (track.title_zh || track.title || '音乐') : '音乐',
    // 副标题必须和 audio.setNowPlaying 里的 artist 一致：App 在每次 nowPlaying 更新时
    // 会把胶囊副标题同步成 artist，如果我们这里写「artist · album」，两边会来回覆盖，
    // 胶囊宽度就会忽长忽短（每次切歌词/暂停播放都跳一下）。
    subtitle: track ? (track.artist || track.album || '') : '',
    statusText: playingNow ? '正在播放' : '已暂停',
    // 胶囊优先显示歌曲封面；不给 iconUrl 时宿主只能一直用插件图标
    iconUrl: nativeArtworkUrl(track?.cover_url) || '',
    isPlaying: playingNow,
    mode: 'mini',
    keepOutsideApp: false,
    // 胶囊紧凑态如果支持长行（App 侧渲染），这三个会直接显示成上/暂停/下
    actions: [
      { id: 'prev', label: '上一首', icon: 'previous' },
      { id: 'toggle', label: playingNow ? '暂停' : '播放', icon: playingNow ? 'pause' : 'play' },
      { id: 'next', label: '下一首', icon: 'next' },
    ],
  }
}

function minimizeToCapsule() {
  const sdkShell = props.hostSdk?.shell;
  if (typeof sdkShell?.minimize !== 'function') {
    goDashboard();
    return
  }
  try {
    const result = sdkShell.minimize(capsulePayload());
    if (result && typeof result.catch === 'function') result.catch(() => goDashboard());
  } catch {
    goDashboard();
  }
}

function minimizePlayer() {
  // App 容器里优先最小化成胶囊，播放继续；老版本再退回关闭插件
  if (isNativeHost()) {
    minimizeToCapsule();
    return
  }
  showMiniBar(props.api, props.pluginId);
  emit('close');
}

let exiting = false;
// 原生容器的宿主事件取消订阅（组件卸载时统一清理）
const hostOffList = [];

/** 关闭插件页：优先用 App 2.0.6+ 的正式 API，老容器再回落到原始消息。 */
function closeHostPlugin() {
  const sdk = props.hostSdk;
  try {
    if (typeof sdk?.shell?.close === 'function') {
      sdk.shell.close();
      return
    }
    if (typeof sdk?.navigation?.close === 'function') {
      sdk.navigation.close();
      return
    }
  } catch {
    /* 回落到原始桥接 */
  }
  closePlugin();
}

/** 离开插件页，回到 MP 仪表盘。 */
function goDashboard() {
  // 原生 App 里没有 MP 的 hash 路由，交给容器关闭插件页
  if (isNativeHost()) {
    closeHostPlugin();
    return
  }
  location.hash = '#/dashboard';
}

/** 侧边栏最小化：还在播放才显示迷你条，已清空则直接回仪表盘。 */
function minimizePage() {
  // App 容器里最小化成胶囊，播放不中断
  if (isNativeHost()) {
    minimizeToCapsule();
    return
  }
  if (current.value && queue.value.length) showMiniBar(props.api, props.pluginId);
  else dismissMiniBar();
  goDashboard();
}

/** 退出：停止播放并清空队列，不留下迷你条与悬浮歌词。 */
function exitPlayer() {
  exiting = true;
  // 彻底退出：停止音频、清空当前曲目与队列，下次进来是未播放状态
  clearCurrent();
  if (props.mode === 'dialog') emit('close');
  else goDashboard();
}

// 手机竖屏：页面保持满屏，只把底部播放栏抬到 MP 原生导航上方
const mobilePortraitMedia = window.matchMedia('(max-width: 760px) and (orientation: portrait)');
let fitTimer = null;

/**
 * 弹窗模式下让宿主的弹窗内容铺满可视宽度。
 * Vuetify 普通弹窗会给 .v-overlay__content 设 width: calc(100% - 48px) + margin: 24px，
 * 手机上就会左右各留一条缝；插件的 max-width 覆盖不了 width，只能在这里补一次。
 * 只在窄屏（宿主本应全屏）时生效，宽屏 PC 的 76vw 布局不受影响。
 */
function fitHostDialogFrame() {
  if (isNativeHost() || props.mode === 'page') return
  const narrow = window.innerWidth < 960;
  let node = rootRef.value?.parentElement;
  while (node && !node.classList?.contains('v-overlay__content')) node = node.parentElement;
  if (!node) return
  if (narrow) {
    node.style.width = '100%';
    node.style.maxWidth = '100%';
    node.style.maxHeight = '100%';
    node.style.margin = '0';
  } else {
    // 宽屏交还给宿主的 max-width 布局（我们通过 layout 事件下发 76vw/92vw）
    node.style.width = '';
    node.style.maxHeight = '';
    node.style.margin = '';
  }
}

function fitHostViewport() {
  if (!rootRef.value) return
  fitHostDialogFrame();
  // 原生容器：高度由宿主决定，只把安全区底边让出来（没有 MP 的底部导航）
  if (isNativeHost()) {
    rootRef.value.style.height = '';
    const style = getComputedStyle(document.documentElement);
    const safeBottom = Number.parseFloat(style.getPropertyValue('--mp-safe-bottom')) || 0;
    rootRef.value.style.setProperty('--mp-bottom-inset', `${Math.max(0, safeBottom)}px`);
    return
  }
  if (!mobilePortraitMedia.matches) {
    rootRef.value.style.height = '';
    rootRef.value.style.removeProperty('--mp-bottom-inset');
    return
  }
  const rect = rootRef.value.getBoundingClientRect();
  // 用 visualViewport 取真正可见的底部，兼容移动端地址栏/缩放，避免底部被浏览器 UI 盖住
  const vv = window.visualViewport;
  const viewBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
  // 页面与弹窗都按「容器顶部 → 可见底部」定高，保证播放条整条可见
  const targetHeight = Math.max(320, Math.round(viewBottom - rect.top));
  rootRef.value.style.height = `${targetHeight}px`;
  if (props.mode !== 'page') {
    rootRef.value.style.removeProperty('--mp-bottom-inset');
    return
  }
  const nav = document.querySelector('.footer-nav-container');
  if (!nav) {
    rootRef.value.style.removeProperty('--mp-bottom-inset');
    return
  }
  const navTop = nav.getBoundingClientRect().top;
  // 主控条底边停在 MP 底部导航上沿再留 8px
  const inset = Math.max(0, viewBottom - navTop + 8);
  rootRef.value.style.setProperty('--mp-bottom-inset', `${Math.round(inset)}px`);
}

/* ------------------------------------------------------------------ 手机返回键 */
// 在历史记录里压入一个同地址的守护层：手机返回先被我们拦截，
// 依次关闭播放页/弹层/详情，最后才真正退出插件回到 MP。
let historyGuardActive = false;

function pushHistoryGuard() {
  try {
    history.pushState({ ...(history.state || {}), mpMusicGuard: true }, '', location.href);
    historyGuardActive = true;
  } catch {
    historyGuardActive = false;
  }
}

function exitFromBack() {
  // 刚点过 ✕ 彻底退出：随后的路由返回不要再按“最小化”处理，避免又弹出迷你条
  if (exiting) {
    dismissMiniBar();
    hideFloatingLyrics();
    return
  }
  // 返回到底：保留播放，回到 MP 页面
  if (props.mode === 'dialog') minimizePlayer();
  else minimizePage();
}

/** 原生容器的返回键：先在插件内部逐级关闭，关不掉再交回宿主退出。 */
function handleHostBack() {
  if (handleInternalBack()) {
    reportBack(true);
    return
  }
  reportBack(false);
}

/** 内部逐级返回；返回 true 表示已在本插件内处理。 */
function handleInternalBack() {
  if (coverPickerOpen.value) { closeCoverPicker(); return true }
  if (previewOpen.value) { previewOpen.value = false; return true }
  if (playlistPickerOpen.value) { closePlaylistPicker(); return true }
  if (qualityMenuOpen.value) { qualityMenuOpen.value = false; return true }
  if (neteaseLoginOpen.value) { closeNeteaseLogin(); return true }
  if (stylePanelOpen.value) { stylePanelOpen.value = false; return true }
  if (fxMenuOpen.value) { fxMenuOpen.value = false; return true }
  if (trackMenuOpen.value) { trackMenuOpen.value = false; return true }
  if (trackDetailOpen.value) { trackDetailOpen.value = false; return true }
  if (insertOpen.value) { insertOpen.value = false; return true }
  if (volOpen.value) { volOpen.value = false; return true }
  if (volOpenNp.value) { volOpenNp.value = false; return true }
  if (castInfoOpen.value) { castInfoOpen.value = false; return true }
  if (castPanelOpen.value) { castPanelOpen.value = false; return true }
  if (barCastOpen.value) { barCastOpen.value = false; return true }
  if (queueOpen.value) { queueOpen.value = false; return true }
  if (npOpen.value) { npOpen.value = false; return true }
  if (albumDetail.value) { closeAlbum(); return true }
  if (neteaseDetail.value) { closeNeteaseDetail(); return true }
  if (view.value === 'folders' && localMode.value === 'folders' && folder.value.parent) {
    loadFolder(folder.value.parent);
    return true
  }
  if (view.value === 'search') {
    view.value = 'albums';
    searchResults.value = [];
    neteaseSearchResults.value = [];
    neteaseAlbumResults.value = [];
    folderResults.value = [];
    loadAlbums();
    return true
  }
  if (view.value !== 'discover') {
    switchView('discover');
    return true
  }
  return false
}

/** 当前是否有可以被返回键消费的内部页面/弹层（不执行动作）。 */
function hasInternalLayer() {
  return (
    coverPickerOpen.value || previewOpen.value || playlistPickerOpen.value ||
    qualityMenuOpen.value || neteaseLoginOpen.value || stylePanelOpen.value ||
    fxMenuOpen.value || trackMenuOpen.value || trackDetailOpen.value ||
    insertOpen.value || volOpen.value || volOpenNp.value || castInfoOpen.value ||
    castPanelOpen.value || barCastOpen.value || queueOpen.value || npOpen.value ||
    !!albumDetail.value || !!neteaseDetail.value || view.value !== 'discover'
  )
}

/* ------------------------------------------------------------------ App 返回键 */
// 官方 shell 的 nav.back 只会关它自己的弹窗，然后看页面上有没有 .v-overlay--active：
// 有就派发一次 Escape 并回报 handled=true，没有就交回原生关闭插件。
// 所以我们用同名的隐形守卫层 + Escape 监听，让内部页面也能逐级返回；
// 等 App 作者提供正式的插件返回回调后，这里可以整段删掉。
let shellBackGuard = null;
// App 2.0.6+ 提供 hostSdk.navigation.onBack，优先级高于 Escape 兼容层
let shellBackViaSdk = false;

function syncShellBackGuard() {
  if (shellBackViaSdk) return
  const need = hasInternalLayer();
  if (!isNativeHost() || !isShellHost()) {
    if (shellBackGuard) {
      shellBackGuard.remove();
      shellBackGuard = null;
    }
    return
  }
  if (need) {
    if (!shellBackGuard) {
      shellBackGuard = document.createElement('div');
      shellBackGuard.className = 'v-overlay--active mp-shell-back-guard';
      shellBackGuard.setAttribute('aria-hidden', 'true');
      shellBackGuard.style.cssText =
        'position:fixed;left:0;top:0;width:0;height:0;opacity:0;pointer-events:none;';
      document.body.appendChild(shellBackGuard);
    }
  } else if (shellBackGuard) {
    shellBackGuard.remove();
    shellBackGuard = null;
  }
}

function onShellBackKey(event) {
  if (event.key !== 'Escape' || !shellBackGuard) return
  if (!handleInternalBack()) return
  event.preventDefault();
  event.stopImmediatePropagation();
  syncShellBackGuard();
}

/** App 里切后台再回来时，原生可能仍在播：主动补一次进度与按钮状态。 */
function onHostVisibility() {
  if (document.hidden) return
  if (!isNativeHost()) return
  syncNativeStatus()
    .then(() => syncLyricClockNow())
    .catch(() => syncLyricClockNow());
}

watchEffect(syncShellBackGuard);

function onPopState() {
  if (!historyGuardActive) return
  if (handleInternalBack()) {
    // 内部还有页面可回：补回守护层，保证继续留在插件里
    pushHistoryGuard();
    return
  }
  historyGuardActive = false;
  window.removeEventListener('popstate', onPopState);
  exitFromBack();
}

onMounted(async () => {
  // 重新进入插件页：清掉上一次的“退出中”标记
  exiting = false;
  // MoviePilot App 原生容器：初始化桥接，接管返回键与安全区
  installBridge();
  hostNative.value = isNativeHost();
  // 注入 App 原生音频能力；网页端 hostSdk 为空，自动回落到 <audio>
  initNativeAudio(props.hostSdk || null);
  // 状态栏红心按钮：点一下走插件自己的收藏逻辑（本地列表 / 网易云接口）
  setNativeLikeHandler(() => toggleLike());
  // 状态栏自定义按钮：只有一个播放模式按钮，点一下按 列表 → 单曲 → 随机 循环
  setNativeActionHandler((id) => {
    if (id === 'mode') {
      playMode.value = playMode.value === 'list'
        ? 'single'
        : playMode.value === 'single' ? 'shuffle' : 'list';
    } else if (id === 'loop') {
      playMode.value = playMode.value === 'single' ? 'list' : 'single';
    } else if (id === 'shuffle') {
      playMode.value = playMode.value === 'shuffle' ? 'list' : 'shuffle';
    }
    // 投送时播放模式要同步给设备，否则只有界面图标变了
    if (castOutput.value === 'device') castControl('mode', playMode.value);
  });
  // 悬浮歌词浮层：宿主实现了浮层 API 才开放，浮层上的按钮回推到播放内核
  lyricOverlaySupported.value = supportsLyricOverlay();
  hostOffList.push(onNativeLyricOverlayAction((evt) => {
    const id = String(evt?.actionId || evt?.action || evt?.data?.actionId || '');
    if (id === 'prev') prev();
    else if (id === 'next') next();
    else if (id === 'toggle' || id === 'togglePlayPause') toggle();
    else if (id === 'close') {
      lyricOverlayEnabled.value = false;
      localStorage.setItem(LYRIC_OVERLAY_KEY, '0');
      syncLyricOverlay();
    }
  }));
  // 从后台/其他页面回来时，原生可能还在播：主动拉一次状态补回进度与按钮
  syncNativeStatus().catch(() => {});
  document.addEventListener('visibilitychange', onHostVisibility);
  if (isNativeHost()) {
    const shell = isShellHost();
    if (!shell) {
      // 独立 WebView：直接接原生的 nav.back
      hostOffList.push(onHostEvent('nav.back', handleHostBack));
    } else {
      const navSdk = props.hostSdk?.navigation;
      if (typeof navSdk?.onBack === 'function') {
        // App 2.0.6+：正式返回委托，插件内部页面优先消费
        const off = navSdk.onBack(() => handleInternalBack());
        if (typeof off === 'function') hostOffList.push(off);
        shellBackViaSdk = true;
      } else {
        // 旧壳：用隐形守卫层把 Escape 转给插件内部
        document.addEventListener('keydown', onShellBackKey, true);
        syncShellBackGuard();
      }
    }
    // 安全区变化（旋转、全屏切换）后重新计算底部留白
    hostOffList.push(onHostEvent('safeArea.update', () => fitHostViewport()));
    // 悬浮胶囊上的快捷按钮（2.0.6+）
    const sdkShell = props.hostSdk?.shell;
    if (typeof sdkShell?.onCapsuleAction === 'function') {
      const off = sdkShell.onCapsuleAction((evt) => {
        const id = String(evt?.actionId || evt?.data?.actionId || '');
        if (id === 'toggle') toggle();
        else if (id === 'prev') prev();
        else if (id === 'next') next();
      });
      if (typeof off === 'function') hostOffList.push(off);
    }
    hostOffList.push(
      onHostEvent('plugin.unmount', () => {
        // 容器回收前把进度落盘，下次进来能接着播
        pauseWithFade();
        saveProgressNow();
      }),
    );
    // shell 挂载完成后会自己发 plugin.mounted，不要重复发
    if (!shell) notifyMounted({ pluginId: props.pluginId, mode: 'page' });
  }
  // 插件界面打开时先收起悬浮条，离开后再恢复
  suspendMiniBar();
  // 迷你条/悬浮歌词点封面、名称时直接打开播放页
  registerNpOpener(() => {
    if (current.value) npOpen.value = true;
  });
  fitHostViewport();
  window.addEventListener('resize', fitHostViewport);
  window.addEventListener('resize', invalidateLyricMetrics);
  window.visualViewport?.addEventListener('resize', fitHostViewport);
  window.visualViewport?.addEventListener('scroll', fitHostViewport);
  fitTimer = setTimeout(fitHostViewport, 300);
  savedWebVolume = volume.value;
  setToastHandler(toast);
  // 恢复/切歌时用来刷新过期的流地址
  setPluginApi(props.api);
  // 切到后台/回前台时同步屏幕常亮状态并落盘进度
  document.addEventListener('visibilitychange', onDocumentVisibility);
  window.addEventListener('pointermove', onVolumeMove);
  window.addEventListener('pointerup', stopVolumeDrag);
  await Promise.all([loadStats(), loadAlbums(), loadArtists(), loadLyricStyle(), loadCastState()]);
  // 网易云账号状态单独拉取，不阻塞首屏
  loadNeteaseStatus().then(() => {
    // 正在播网易云歌曲、但本地还没有红心缓存（首次升级/换账号）时补拉一次，
    // 否则切屏回来爱心会先消失，等用户点开网易云页才恢复
    if (netease.value.logged_in && isNeteaseTrack(current.value) && !neteaseLikedIds.value.length) {
      client
        .get(props.api, '/netease/liked')
        .then((data) => {
          neteaseLikedIds.value = (data?.ids || []).map((id) => String(id));
        })
        .catch(() => {});
    }
  });
  // 调音预设也单独拉取，音频链建好后会自动套用
  loadEqState();
  if (current.value) loadLyrics(current.value);
  await loadPlaybackInfo();
  // 从迷你条点封面/名称进来的：直接打开播放页
  if (consumeNowPlayingRequest() && current.value) npOpen.value = true;
  lastScanRunning = !!scanInfo.value?.running;
  scanPollTimer = setInterval(pollScan, 2500);
  setCastRouter(routeCastControl);
  castPollTimer = setInterval(pollCastStatus, 4000);
  lyricTimer = setInterval(() => {
    lyricTick += 1;
    if (castOutput.value === 'device') {
      // 用设备真实传输状态外推，不看会被本地音频暂停事件污染的 playing
      const extra = isCastPlaying() && !castHolding() ? (Date.now() - castProgressAt) / 1000 : 0;
      const target = Math.min(duration.value || Number.MAX_SAFE_INTEGER, progress.value + extra);
      // 设备轮询位置偶尔会略滞后，避免歌词时间每 4 秒倒退造成来回跳行
      if (Date.now() - lyricSeekAt < 1500 || target >= lyricTime.value - 0.15) {
        lyricTime.value = target;
      }
    } else if (nativePlaying.value) {
      // App 原生播放：进度由宿主事件更新
      lyricTime.value = progress.value || 0;
    } else {
      lyricTime.value = getExistingAudio()?.currentTime || 0;
    }
    // 进度条平滑：只有投送才需要按采样时间外推；网页播放不必每 100ms 触发一次重渲染
    if (castOutput.value === 'device') {
      castTick.value = Date.now();
      syncCastNowPlaying();
    }
    // 歌词高亮时钟：播放页展开时按 100ms 跟随；收起后降到 500ms，
    // 避免整棵组件（含歌词列表）每秒十次重渲染拖累频谱/VU
    const lyricsVisible = npOpen.value && lyricsOpen.value;
    if (lyricsVisible || lyricTick % 5 === 0) {
      lyricClock.value = (lyricTime.value || 0) * 1000;
    }
  }, 100);
  ensureFxObserver();
  draw();
  // 手机返回键：压一个同地址守卫，逐级关闭内部页面。
  // 原生 App 里返回由容器接管（nav.back），不能再压 history 守卫。
  if (!isNativeHost()) {
    pushHistoryGuard();
    window.addEventListener('popstate', onPopState);
  }
});

// 自动切歌（含仪表盘发起）时同步歌词与系统媒体通知
watch(
  () => current.value?.id,
  (id, previousId) => {
    if (!id || id === previousId || !current.value) return
    // 新歌从头开始：清掉上一首遗留的歌词时间，避免下一首歌词直接停在最后
    lyricTime.value = 0;
    lyricClock.value = 0;
    // 频谱改用绝对 dB 映射后没有每段自适应状态要重置；
    // 电平本身也不硬清零，交给原有的平滑自然过渡，避免切歌瞬间柱子/指针突然跳一下
    loadLyrics(current.value);
    updateMediaSession(current.value);
    loadPlaybackInfo();
  }
);

// 直出失败自动转码、切换网页/设备输出时，同步播放页的音质徽标
// 投送或 App 原生播放开始后频谱/VU 无从解码，自动退回黑胶，避免停在一条假曲线上
watch([castOutput, nativePlaying], () => {
  if (!spectrumUnavailable.value) return
  if (effect.value !== 'bars' && effect.value !== 'vu') return
  effect.value = 'vinyl';
  stylePanelOpen.value = false;
});
watch([castOutput, fallbackTranscode], () => {
  loadPlaybackInfo();
});

// 打开播放页、切到频谱/VU、或暂停后恢复播放时重新启动动画循环
watch([npOpen, effect, activePlaying], () => {
  if (npOpen.value && (effect.value === 'bars' || effect.value === 'vu') && !rafId) {
    lastDrawAt = 0;
    draw();
  }
});

// 最小化到胶囊后，切歌/暂停/播放/换封面同步更新胶囊上的歌名、按钮与封面
watch([activePlaying, () => current.value?.id, () => current.value?.cover_url], () => {
  const sdkShell = props.hostSdk?.shell;
  if (typeof sdkShell?.updateCapsule !== 'function') return
  try {
    sdkShell.updateCapsule(capsulePayload());
  } catch {
    /* 没最小化时宿主会忽略 */
  }
});

onBeforeUnmount(() => {
  // App 返回键兼容层：移除 Escape 监听与隐形守卫层
  document.removeEventListener('keydown', onShellBackKey, true);
  document.removeEventListener('visibilitychange', onHostVisibility);
  setNativeLikeHandler(null);
  setNativeActionHandler(null);
  // 插件页关闭时收起浮层；最小化到胶囊时组件仍在，浮层继续显示
  hideNativeLyricOverlay();
  if (shellBackGuard) {
    shellBackGuard.remove();
    shellBackGuard = null;
  }
  // 取消原生容器事件订阅
  while (hostOffList.length) {
    try {
      hostOffList.pop()();
    } catch {
      /* 忽略 */
    }
  }
  window.removeEventListener('popstate', onPopState);
  stopQrPolling();
  if (neteaseSmsTimer) clearInterval(neteaseSmsTimer);
  window.removeEventListener('pointermove', onVolumeMove);
  window.removeEventListener('pointerup', stopVolumeDrag);
  document.removeEventListener('visibilitychange', onDocumentVisibility);
  // 关闭插件页时释放屏幕常亮，避免宿主 Activity 一直保持亮屏
  setKeepScreenOn(false);
  window.removeEventListener('resize', fitHostViewport);
  window.removeEventListener('resize', invalidateLyricMetrics);
  window.visualViewport?.removeEventListener('resize', fitHostViewport);
  window.visualViewport?.removeEventListener('scroll', fitHostViewport);
  if (fitTimer) clearTimeout(fitTimer);
  if (castPollTimer) clearInterval(castPollTimer);
  clearCastHold();
  if (castVolumeTimer) clearTimeout(castVolumeTimer);
  if (lyricTimer) clearInterval(lyricTimer);
  if (lyricOffsetTimer) clearTimeout(lyricOffsetTimer);
  if (scanPollTimer) clearInterval(scanPollTimer);
  cancelAnimationFrame(rafId);
  if (fxResizeObserver) {
    fxResizeObserver.disconnect();
    fxResizeObserver = null;
  }
  // 音频与 AudioContext 由 playback 单例持有，关闭弹窗不停止播放
  castRouterActive = false;
  setToastHandler(null);
  registerNpOpener(null);
  // 关闭插件页时不再自动弹出迷你条：只有用户主动点过「最小化」才保留，
  // 从侧边栏进来后点 X 关闭就应该安静地回到 MP，不要再多出一个小播放条。
  // App 容器里迷你条和悬浮歌词都无法跨页存活，一律收起。
  if (isNativeHost()) {
    dismissMiniBar();
    hideFloatingLyrics();
  } else if (exiting || !current.value || !queue.value.length) {
    dismissMiniBar();
    if (exiting) hideFloatingLyrics();
  } else {
    resumeMiniBar();
  }
});

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("div", {
    ref_key: "rootRef",
    ref: rootRef,
    class: _normalizeClass(["mp-root", [__props.mode, { native: hostNative.value }]]),
    onClick: closeFloatingMenus
  }, [
    (__props.mode === 'dialog')
      ? (_openBlock(), _createElementBlock("div", _hoisted_1, [
          _cache[77] || (_cache[77] = _createElementVNode("span", { class: "mp-dlg-title" }, "音乐库", -1)),
          _cache[78] || (_cache[78] = _createElementVNode("span", { class: "mp-dlg-hint" }, "插件页弹窗", -1)),
          _createElementVNode("div", { class: "mp-dlg-actions" }, [
            _createElementVNode("button", {
              class: "mp-dlg-close",
              title: "最小化到悬浮播放条",
              onClick: minimizePlayer
            }, [...(_cache[76] || (_cache[76] = [
              _createElementVNode("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M19 13H5v-2h14v2z" })
              ], -1)
            ]))]),
            _createElementVNode("button", {
              class: "mp-dlg-close",
              title: "退出并暂停播放",
              onClick: exitPlayer
            }, "✕")
          ])
        ]))
      : _createCommentVNode("", true),
    _createElementVNode("div", _hoisted_2, [
      _createElementVNode("aside", _hoisted_3, [
        _cache[81] || (_cache[81] = _createElementVNode("div", { class: "mp-brand" }, [
          _createElementVNode("div", { class: "mp-logo" }, "♪"),
          _createElementVNode("div", { class: "mp-brand-text" }, [
            _createElementVNode("b", null, "音乐"),
            _createElementVNode("i", null, "MOVIEPILOT")
          ])
        ], -1)),
        _createElementVNode("div", _hoisted_4, [
          (_openBlock(), _createElementBlock(_Fragment, null, _renderList(navs, (item) => {
            return _createElementVNode("button", {
              key: item.key,
              class: _normalizeClass(["mp-nav", { active: view.value === item.key, netease: item.key === 'netease' }]),
              onClick: $event => (switchView(item.key))
            }, [
              _cache[79] || (_cache[79] = _createElementVNode("span", { class: "mp-nav-dot" }, null, -1)),
              _createElementVNode("span", _hoisted_6, _toDisplayString(item.label), 1)
            ], 10, _hoisted_5)
          }), 64))
        ]),
        (__props.mode === 'page')
          ? (_openBlock(), _createElementBlock("div", _hoisted_7, [
              _createElementVNode("button", {
                class: "mp-icon",
                title: "最小化到悬浮播放条",
                onClick: minimizePage
              }, [...(_cache[80] || (_cache[80] = [
                _createElementVNode("svg", {
                  class: "mp-svg",
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true"
                }, [
                  _createElementVNode("path", { d: "M19 13H5v-2h14v2z" })
                ], -1)
              ]))]),
              _createElementVNode("button", {
                class: "mp-icon",
                title: "退出并暂停播放",
                onClick: exitPlayer
              }, "✕")
            ]))
          : _createCommentVNode("", true),
        _createElementVNode("div", _hoisted_8, [
          _createElementVNode("i", {
            class: _normalizeClass(["mp-status-dot", { off: !stats.value }])
          }, null, 2),
          _createElementVNode("span", null, _toDisplayString(statusText.value), 1)
        ])
      ]),
      _createElementVNode("main", _hoisted_9, [
        (view.value !== 'settings' && view.value !== 'artists')
          ? (_openBlock(), _createElementBlock("header", _hoisted_10, [
              _createElementVNode("label", _hoisted_11, [
                _cache[82] || (_cache[82] = _createElementVNode("span", { class: "mp-search-ico" }, "⌕", -1)),
                _withDirectives(_createElementVNode("input", {
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((searchText).value = $event)),
                  placeholder: "搜索歌曲、专辑、艺人",
                  onKeyup: _withKeys(doSearch, ["enter"])
                }, null, 544), [
                  [_vModelText, searchText.value]
                ])
              ]),
              (scanText.value)
                ? (_openBlock(), _createElementBlock("div", {
                    key: 0,
                    class: _normalizeClass(["mp-scan", { running: scanBusy.value }]),
                    title: scanText.value
                  }, [
                    _cache[83] || (_cache[83] = _createElementVNode("i", { class: "mp-scan-dot" }, null, -1)),
                    _createElementVNode("span", null, _toDisplayString(scanText.value), 1)
                  ], 10, _hoisted_12))
                : _createCommentVNode("", true),
              (__props.mode === 'page')
                ? (_openBlock(), _createElementBlock("div", _hoisted_13, [
                    _createElementVNode("button", {
                      class: "mp-icon",
                      title: "最小化到悬浮播放条",
                      onClick: minimizePage
                    }, [...(_cache[84] || (_cache[84] = [
                      _createElementVNode("svg", {
                        class: "mp-svg",
                        viewBox: "0 0 24 24",
                        "aria-hidden": "true"
                      }, [
                        _createElementVNode("path", { d: "M19 13H5v-2h14v2z" })
                      ], -1)
                    ]))]),
                    _createElementVNode("button", {
                      class: "mp-icon",
                      title: "退出并暂停播放",
                      onClick: exitPlayer
                    }, "✕")
                  ]))
                : _createCommentVNode("", true)
            ]))
          : _createCommentVNode("", true),
        _createElementVNode("div", {
          ref_key: "contentRef",
          ref: contentRef,
          class: "mp-content"
        }, [
          (view.value === 'settings')
            ? (_openBlock(), _createBlock(SettingsPanel, {
                key: 0,
                api: __props.api,
                onSaved: onSettingsSaved,
                onNeteaseLogin: switchNeteaseAccountFromSettings
              }, null, 8, ["api"]))
            : (albumDetail.value)
              ? (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                  _createElementVNode("button", {
                    class: "mp-back",
                    onClick: closeAlbum
                  }, "← 返回"),
                  _createElementVNode("div", _hoisted_14, [
                    _createElementVNode("div", _hoisted_15, [
                      (albumDetail.value.cover_url)
                        ? (_openBlock(), _createElementBlock("img", {
                            key: 0,
                            src: _unref(client).assetUrl(albumDetail.value.cover_url),
                            onError: hideImg
                          }, null, 40, _hoisted_16))
                        : _createCommentVNode("", true)
                    ]),
                    _createElementVNode("div", _hoisted_17, [
                      _createElementVNode("h1", null, _toDisplayString(albumDetail.value.title), 1),
                      _createElementVNode("p", null, _toDisplayString(albumDetail.value.album_artist || '未知艺人') + " · " + _toDisplayString(albumDetail.value.year || '—') + " · " + _toDisplayString(albumDetail.value.tracks.length) + " 首", 1),
                      _createElementVNode("div", _hoisted_18, [
                        _createElementVNode("button", {
                          class: "mp-primary",
                          onClick: _cache[1] || (_cache[1] = $event => (playAlbum(albumDetail.value)))
                        }, "▶ 播放全部"),
                        _createElementVNode("button", {
                          class: "mp-ghost",
                          onClick: _cache[2] || (_cache[2] = $event => (addDetailToQueue(albumDetail.value)))
                        }, "＋ 添加到播放列表")
                      ])
                    ])
                  ]),
                  _createElementVNode("div", _hoisted_19, [
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(albumDetail.value.tracks, (track, index) => {
                      return (_openBlock(), _createElementBlock("button", {
                        key: track.id,
                        class: _normalizeClass(["mp-track", { active: _unref(current)?.id === track.id }]),
                        onClick: $event => (playTrack(track, index))
                      }, [
                        _createElementVNode("span", _hoisted_21, _toDisplayString(index + 1), 1),
                        _createElementVNode("span", _hoisted_22, [
                          (track.cover_url)
                            ? (_openBlock(), _createElementBlock("img", {
                                key: 0,
                                src: coverSrc(track),
                                alt: "",
                                loading: "lazy",
                                onError: hideImg
                              }, null, 40, _hoisted_23))
                            : (_openBlock(), _createElementBlock("span", _hoisted_24, "♪"))
                        ]),
                        _createElementVNode("span", _hoisted_25, [
                          _createElementVNode("b", null, _toDisplayString(displayTitle(track)), 1),
                          _createElementVNode("i", null, _toDisplayString(track.artist || albumDetail.value.album_artist), 1)
                        ]),
                        _createElementVNode("span", _hoisted_26, _toDisplayString(track.quality), 1),
                        _createElementVNode("span", _hoisted_27, _toDisplayString(fmt(track.duration)), 1),
                        _createElementVNode("span", _hoisted_28, [
                          _createElementVNode("span", {
                            class: "mp-track-add",
                            role: "button",
                            title: "下一首播放",
                            onClick: _withModifiers($event => (addTrackToQueue(track, 'next')), ["stop"])
                          }, [...(_cache[85] || (_cache[85] = [
                            _createElementVNode("svg", {
                              class: "mp-svg",
                              viewBox: "0 0 24 24",
                              "aria-hidden": "true"
                            }, [
                              _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
                            ], -1)
                          ]))], 8, _hoisted_29),
                          _createElementVNode("span", {
                            class: "mp-track-add",
                            role: "button",
                            title: "更多",
                            onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
                          }, [...(_cache[86] || (_cache[86] = [
                            _createElementVNode("svg", {
                              class: "mp-svg",
                              viewBox: "0 0 24 24",
                              "aria-hidden": "true"
                            }, [
                              _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
                            ], -1)
                          ]))], 8, _hoisted_30)
                        ])
                      ], 10, _hoisted_20))
                    }), 128))
                  ])
                ], 64))
              : (neteaseDetail.value)
                ? (_openBlock(), _createElementBlock(_Fragment, { key: 2 }, [
                    _createElementVNode("button", {
                      class: "mp-back",
                      onClick: closeNeteaseDetail
                    }, "← 返回"),
                    _createElementVNode("div", _hoisted_31, [
                      _createElementVNode("div", _hoisted_32, [
                        (neteaseDetail.value.cover_url)
                          ? (_openBlock(), _createElementBlock("img", {
                              key: 0,
                              src: _unref(client).assetUrl(neteaseDetail.value.cover_url),
                              onError: hideImg
                            }, null, 40, _hoisted_33))
                          : _createCommentVNode("", true)
                      ]),
                      _createElementVNode("div", _hoisted_34, [
                        _createElementVNode("h1", null, [
                          _cache[87] || (_cache[87] = _createElementVNode("span", { class: "mp-netease-tag" }, "网易云", -1)),
                          _createTextVNode(_toDisplayString(neteaseDetail.value.title), 1)
                        ]),
                        _createElementVNode("p", null, [
                          (neteaseDetail.value.artist)
                            ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                                _createTextVNode(_toDisplayString(neteaseDetail.value.artist) + " · ", 1)
                              ], 64))
                            : _createCommentVNode("", true),
                          _createTextVNode(" " + _toDisplayString(neteaseDetail.value.track_count || neteaseDetail.value.tracks.length) + " 首 ", 1)
                        ]),
                        _createElementVNode("div", _hoisted_35, [
                          _createElementVNode("button", {
                            class: "mp-primary netease",
                            disabled: !neteaseDetail.value.tracks.length,
                            onClick: playNeteaseDetail
                          }, "▶ 播放全部", 8, _hoisted_36),
                          _createElementVNode("button", {
                            class: "mp-ghost",
                            disabled: !neteaseDetail.value.tracks.length,
                            onClick: _cache[3] || (_cache[3] = $event => (addDetailToQueue(neteaseDetail.value)))
                          }, "＋ 添加到播放列表", 8, _hoisted_37)
                        ])
                      ])
                    ]),
                    (neteaseDetail.value.loading)
                      ? (_openBlock(), _createElementBlock("div", _hoisted_38, "加载中…"))
                      : (_openBlock(), _createElementBlock("div", _hoisted_39, [
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(neteaseDetail.value.tracks, (track, index) => {
                            return (_openBlock(), _createElementBlock("div", {
                              key: track.id,
                              class: _normalizeClass(["mp-track clickable net", { active: _unref(current)?.id === track.id, unavailable: track.unavailable }]),
                              onClick: $event => (playNeteaseList(neteaseDetail.value.tracks, index))
                            }, [
                              _createElementVNode("span", _hoisted_41, _toDisplayString(index + 1), 1),
                              _createElementVNode("span", _hoisted_42, [
                                (track.cover_url)
                                  ? (_openBlock(), _createElementBlock("img", {
                                      key: 0,
                                      src: coverSrc(track),
                                      alt: "",
                                      loading: "lazy",
                                      onError: hideImg
                                    }, null, 40, _hoisted_43))
                                  : (_openBlock(), _createElementBlock("span", _hoisted_44, "♪"))
                              ]),
                              _createElementVNode("span", _hoisted_45, [
                                _createElementVNode("b", null, _toDisplayString(displayTitle(track)), 1),
                                _createElementVNode("i", null, _toDisplayString(track.artist), 1)
                              ]),
                              _createElementVNode("span", _hoisted_46, _toDisplayString(track.quality), 1),
                              _createElementVNode("span", _hoisted_47, _toDisplayString(fmt(track.duration)), 1),
                              _createElementVNode("span", _hoisted_48, [
                                _createElementVNode("span", {
                                  class: "mp-track-add",
                                  role: "button",
                                  title: "下一首播放",
                                  onClick: _withModifiers($event => (addTrackToQueue(track, 'next')), ["stop"])
                                }, [...(_cache[88] || (_cache[88] = [
                                  _createElementVNode("svg", {
                                    class: "mp-svg",
                                    viewBox: "0 0 24 24",
                                    "aria-hidden": "true"
                                  }, [
                                    _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
                                  ], -1)
                                ]))], 8, _hoisted_49),
                                _createElementVNode("span", {
                                  class: _normalizeClass(["mp-track-add", { liked: neteaseLikedIds.value.includes(String(track.source_id)) }]),
                                  role: "button",
                                  title: "网易云我喜欢",
                                  onClick: _withModifiers($event => (toggleNeteaseLike(track)), ["stop"])
                                }, [...(_cache[89] || (_cache[89] = [
                                  _createElementVNode("svg", {
                                    class: "mp-svg",
                                    viewBox: "0 0 24 24",
                                    "aria-hidden": "true"
                                  }, [
                                    _createElementVNode("path", { d: "M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" })
                                  ], -1)
                                ]))], 10, _hoisted_50),
                                _createElementVNode("span", {
                                  class: "mp-track-add",
                                  role: "button",
                                  title: "添加到歌单",
                                  onClick: _withModifiers($event => (openPlaylistPicker(track)), ["stop"])
                                }, [...(_cache[90] || (_cache[90] = [
                                  _createElementVNode("svg", {
                                    class: "mp-svg",
                                    viewBox: "0 0 24 24",
                                    "aria-hidden": "true"
                                  }, [
                                    _createElementVNode("path", { d: "M3 6h12v2H3V6zm0 5h12v2H3v-2zm0 5h8v2H3v-2zm16-6v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5v4z" })
                                  ], -1)
                                ]))], 8, _hoisted_51),
                                _createElementVNode("span", {
                                  class: "mp-track-add",
                                  role: "button",
                                  title: "更多",
                                  onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
                                }, [...(_cache[91] || (_cache[91] = [
                                  _createElementVNode("svg", {
                                    class: "mp-svg",
                                    viewBox: "0 0 24 24",
                                    "aria-hidden": "true"
                                  }, [
                                    _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
                                  ], -1)
                                ]))], 8, _hoisted_52)
                              ])
                            ], 10, _hoisted_40))
                          }), 128))
                        ])),
                    (!neteaseDetail.value.loading && !neteaseDetail.value.tracks.length)
                      ? (_openBlock(), _createElementBlock("div", _hoisted_53, "这个" + _toDisplayString(neteaseDetail.value.kind === 'album' ? '专辑' : '歌单') + "还没有歌曲", 1))
                      : _createCommentVNode("", true)
                  ], 64))
                : (view.value === 'search')
                  ? (_openBlock(), _createElementBlock(_Fragment, { key: 3 }, [
                      _createElementVNode("div", _hoisted_54, [
                        _createElementVNode("h2", null, "搜索「" + _toDisplayString(searchText.value) + "」", 1),
                        _createElementVNode("span", null, _toDisplayString(searchResults.value.length) + " 首本地 · " + _toDisplayString(neteaseSearchResults.value.length) + " 首网易云 · " + _toDisplayString(folderResults.value.length) + " 个文件夹 · " + _toDisplayString(neteaseAlbumResults.value.length) + " 张专辑 ", 1)
                      ]),
                      (searchResults.value.length)
                        ? (_openBlock(), _createElementBlock("section", _hoisted_55, [
                            _createElementVNode("div", _hoisted_56, [
                              _cache[92] || (_cache[92] = _createElementVNode("i", { class: "mp-dot local" }, null, -1)),
                              _cache[93] || (_cache[93] = _createTextVNode("本地", -1)),
                              _createElementVNode("span", null, _toDisplayString(searchResults.value.length), 1)
                            ]),
                            _createElementVNode("div", _hoisted_57, [
                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(searchResults.value, (track, index) => {
                                return (_openBlock(), _createElementBlock("button", {
                                  key: track.id,
                                  class: _normalizeClass(["mp-track", { active: _unref(current)?.id === track.id }]),
                                  onClick: $event => (playTrack(track, index))
                                }, [
                                  _createElementVNode("span", _hoisted_59, _toDisplayString(index + 1), 1),
                                  _createElementVNode("span", _hoisted_60, [
                                    (track.cover_url)
                                      ? (_openBlock(), _createElementBlock("img", {
                                          key: 0,
                                          src: coverSrc(track),
                                          alt: "",
                                          loading: "lazy",
                                          onError: hideImg
                                        }, null, 40, _hoisted_61))
                                      : (_openBlock(), _createElementBlock("span", _hoisted_62, "♪"))
                                  ]),
                                  _createElementVNode("span", _hoisted_63, [
                                    _createElementVNode("b", null, _toDisplayString(displayTitle(track)), 1),
                                    _createElementVNode("i", null, _toDisplayString(track.artist) + " · " + _toDisplayString(track.album), 1)
                                  ]),
                                  _createElementVNode("span", _hoisted_64, _toDisplayString(track.quality), 1),
                                  _createElementVNode("span", _hoisted_65, _toDisplayString(fmt(track.duration)), 1),
                                  _createElementVNode("span", _hoisted_66, [
                                    _createElementVNode("span", {
                                      class: "mp-track-add",
                                      role: "button",
                                      title: "下一首播放",
                                      onClick: _withModifiers($event => (addTrackToQueue(track, 'next')), ["stop"])
                                    }, [...(_cache[94] || (_cache[94] = [
                                      _createElementVNode("svg", {
                                        class: "mp-svg",
                                        viewBox: "0 0 24 24",
                                        "aria-hidden": "true"
                                      }, [
                                        _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
                                      ], -1)
                                    ]))], 8, _hoisted_67),
                                    _createElementVNode("span", {
                                      class: "mp-track-add",
                                      role: "button",
                                      title: "更多",
                                      onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
                                    }, [...(_cache[95] || (_cache[95] = [
                                      _createElementVNode("svg", {
                                        class: "mp-svg",
                                        viewBox: "0 0 24 24",
                                        "aria-hidden": "true"
                                      }, [
                                        _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
                                      ], -1)
                                    ]))], 8, _hoisted_68)
                                  ])
                                ], 10, _hoisted_58))
                              }), 128))
                            ])
                          ]))
                        : _createCommentVNode("", true),
                      (folderResults.value.length)
                        ? (_openBlock(), _createElementBlock("section", _hoisted_69, [
                            _createElementVNode("div", _hoisted_70, [
                              _cache[96] || (_cache[96] = _createElementVNode("i", { class: "mp-dot local" }, null, -1)),
                              _cache[97] || (_cache[97] = _createTextVNode("本地文件夹", -1)),
                              _createElementVNode("span", null, _toDisplayString(folderResults.value.length), 1)
                            ]),
                            _createElementVNode("div", _hoisted_71, [
                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(folderResults.value, (item) => {
                                return (_openBlock(), _createElementBlock("button", {
                                  key: item.path,
                                  class: "mp-folder-item",
                                  onClick: $event => (openFolderFromSearch(item.path))
                                }, [
                                  _cache[98] || (_cache[98] = _createElementVNode("span", { class: "mp-folder-icon" }, "📁", -1)),
                                  _createElementVNode("b", null, _toDisplayString(item.name), 1),
                                  _createElementVNode("span", _hoisted_73, _toDisplayString(item.count) + " 首", 1)
                                ], 8, _hoisted_72))
                              }), 128))
                            ])
                          ]))
                        : _createCommentVNode("", true),
                      (neteaseAlbumResults.value.length)
                        ? (_openBlock(), _createElementBlock("section", _hoisted_74, [
                            _createElementVNode("div", _hoisted_75, [
                              _cache[99] || (_cache[99] = _createElementVNode("i", { class: "mp-dot netease" }, null, -1)),
                              _cache[100] || (_cache[100] = _createTextVNode("网易云专辑", -1)),
                              _createElementVNode("span", null, _toDisplayString(neteaseAlbumResults.value.length), 1)
                            ]),
                            _createElementVNode("div", _hoisted_76, [
                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(neteaseAlbumResults.value, (album) => {
                                return (_openBlock(), _createElementBlock("button", {
                                  key: album.id,
                                  class: "mp-album-card",
                                  onClick: $event => (openNeteaseAlbum(album))
                                }, [
                                  _createElementVNode("div", _hoisted_78, [
                                    (album.cover_url)
                                      ? (_openBlock(), _createElementBlock("img", {
                                          key: 0,
                                          src: album.cover_url,
                                          alt: "",
                                          loading: "lazy",
                                          onError: hideImg
                                        }, null, 40, _hoisted_79))
                                      : (_openBlock(), _createElementBlock("span", _hoisted_80, "♪"))
                                  ]),
                                  _createElementVNode("b", null, _toDisplayString(album.title), 1),
                                  _createElementVNode("i", null, _toDisplayString(album.artist) + " · " + _toDisplayString(album.track_count) + " 首", 1)
                                ], 8, _hoisted_77))
                              }), 128))
                            ])
                          ]))
                        : _createCommentVNode("", true),
                      (neteaseSearchResults.value.length)
                        ? (_openBlock(), _createElementBlock("section", _hoisted_81, [
                            _createElementVNode("div", _hoisted_82, [
                              _cache[101] || (_cache[101] = _createElementVNode("i", { class: "mp-dot netease" }, null, -1)),
                              _cache[102] || (_cache[102] = _createTextVNode("网易云", -1)),
                              _createElementVNode("span", null, _toDisplayString(neteaseSearchResults.value.length), 1)
                            ]),
                            _createElementVNode("div", _hoisted_83, [
                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(neteaseSearchResults.value, (track, index) => {
                                return (_openBlock(), _createElementBlock("div", {
                                  key: track.id,
                                  class: _normalizeClass(["mp-track clickable net", { active: _unref(current)?.id === track.id, unavailable: track.unavailable }]),
                                  onClick: $event => (playNeteaseList(neteaseSearchResults.value, index))
                                }, [
                                  _createElementVNode("span", _hoisted_85, _toDisplayString(index + 1), 1),
                                  _createElementVNode("span", _hoisted_86, [
                                    (track.cover_url)
                                      ? (_openBlock(), _createElementBlock("img", {
                                          key: 0,
                                          src: coverSrc(track),
                                          alt: "",
                                          loading: "lazy",
                                          onError: hideImg
                                        }, null, 40, _hoisted_87))
                                      : (_openBlock(), _createElementBlock("span", _hoisted_88, "♪"))
                                  ]),
                                  _createElementVNode("span", _hoisted_89, [
                                    _createElementVNode("b", null, _toDisplayString(displayTitle(track)), 1),
                                    _createElementVNode("i", null, _toDisplayString(track.artist) + " · " + _toDisplayString(track.album), 1)
                                  ]),
                                  _createElementVNode("span", _hoisted_90, _toDisplayString(track.quality), 1),
                                  _createElementVNode("span", _hoisted_91, _toDisplayString(fmt(track.duration)), 1),
                                  _createElementVNode("span", _hoisted_92, [
                                    _createElementVNode("span", {
                                      class: "mp-track-add",
                                      role: "button",
                                      title: "下一首播放",
                                      onClick: _withModifiers($event => (addTrackToQueue(track, 'next')), ["stop"])
                                    }, [...(_cache[103] || (_cache[103] = [
                                      _createElementVNode("svg", {
                                        class: "mp-svg",
                                        viewBox: "0 0 24 24",
                                        "aria-hidden": "true"
                                      }, [
                                        _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
                                      ], -1)
                                    ]))], 8, _hoisted_93),
                                    _createElementVNode("span", {
                                      class: _normalizeClass(["mp-track-add", { liked: neteaseLikedIds.value.includes(String(track.source_id)) }]),
                                      role: "button",
                                      title: "网易云我喜欢",
                                      onClick: _withModifiers($event => (toggleNeteaseLike(track)), ["stop"])
                                    }, [...(_cache[104] || (_cache[104] = [
                                      _createElementVNode("svg", {
                                        class: "mp-svg",
                                        viewBox: "0 0 24 24",
                                        "aria-hidden": "true"
                                      }, [
                                        _createElementVNode("path", { d: "M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" })
                                      ], -1)
                                    ]))], 10, _hoisted_94),
                                    _createElementVNode("span", {
                                      class: "mp-track-add",
                                      role: "button",
                                      title: "添加到歌单",
                                      onClick: _withModifiers($event => (openPlaylistPicker(track)), ["stop"])
                                    }, [...(_cache[105] || (_cache[105] = [
                                      _createElementVNode("svg", {
                                        class: "mp-svg",
                                        viewBox: "0 0 24 24",
                                        "aria-hidden": "true"
                                      }, [
                                        _createElementVNode("path", { d: "M3 6h12v2H3V6zm0 5h12v2H3v-2zm0 5h8v2H3v-2zm16-6v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5v4z" })
                                      ], -1)
                                    ]))], 8, _hoisted_95),
                                    _createElementVNode("span", {
                                      class: "mp-track-add",
                                      role: "button",
                                      title: "更多",
                                      onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
                                    }, [...(_cache[106] || (_cache[106] = [
                                      _createElementVNode("svg", {
                                        class: "mp-svg",
                                        viewBox: "0 0 24 24",
                                        "aria-hidden": "true"
                                      }, [
                                        _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
                                      ], -1)
                                    ]))], 8, _hoisted_96)
                                  ])
                                ], 10, _hoisted_84))
                              }), 128))
                            ])
                          ]))
                        : _createCommentVNode("", true),
                      (!searchResults.value.length && !folderResults.value.length && !neteaseSearchResults.value.length && !neteaseAlbumResults.value.length && !loading.value)
                        ? (_openBlock(), _createElementBlock("div", _hoisted_97, " 没有找到匹配的内容 "))
                        : _createCommentVNode("", true)
                    ], 64))
                  : (view.value === 'folders')
                    ? (_openBlock(), _createElementBlock(_Fragment, { key: 4 }, [
                        _createElementVNode("div", _hoisted_98, [
                          _createElementVNode("div", _hoisted_99, [
                            _cache[107] || (_cache[107] = _createElementVNode("b", null, "本地", -1)),
                            _createElementVNode("span", null, _toDisplayString(stats.value?.stats?.tracks || 0) + " 首", 1)
                          ]),
                          _createElementVNode("div", _hoisted_100, [
                            _createElementVNode("button", {
                              class: _normalizeClass({ on: localMode.value === 'flat' }),
                              onClick: _cache[4] || (_cache[4] = $event => (setLocalMode('flat')))
                            }, "无文件夹", 2),
                            _createElementVNode("button", {
                              class: _normalizeClass({ on: localMode.value === 'folders' }),
                              onClick: _cache[5] || (_cache[5] = $event => (setLocalMode('folders')))
                            }, "文件夹", 2)
                          ])
                        ]),
                        (localMode.value === 'folders')
                          ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                              _createElementVNode("div", _hoisted_101, [
                                (folder.value.parent)
                                  ? (_openBlock(), _createElementBlock("button", {
                                      key: 0,
                                      class: "mp-back",
                                      onClick: _cache[6] || (_cache[6] = $event => (loadFolder(folder.value.parent)))
                                    }, "← 上级"))
                                  : _createCommentVNode("", true),
                                _createElementVNode("span", _hoisted_102, _toDisplayString(folder.value.path || '音乐目录'), 1),
                                (folder.value.tracks.length)
                                  ? (_openBlock(), _createElementBlock("button", {
                                      key: 1,
                                      class: "mp-primary",
                                      onClick: playFolder
                                    }, "播放本目录"))
                                  : _createCommentVNode("", true)
                              ]),
                              (folder.value.dirs.length)
                                ? (_openBlock(), _createElementBlock("div", _hoisted_103, [
                                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(folder.value.dirs, (dir) => {
                                      return (_openBlock(), _createElementBlock("button", {
                                        key: dir.path,
                                        class: "mp-folder-item",
                                        onClick: $event => (loadFolder(dir.path))
                                      }, [
                                        _cache[108] || (_cache[108] = _createElementVNode("span", { class: "mp-folder-icon" }, "📁", -1)),
                                        _createElementVNode("b", null, _toDisplayString(dir.name), 1)
                                      ], 8, _hoisted_104))
                                    }), 128))
                                  ]))
                                : _createCommentVNode("", true),
                              (folder.value.tracks.length)
                                ? (_openBlock(), _createElementBlock("div", _hoisted_105, [
                                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(folder.value.tracks, (track, index) => {
                                      return (_openBlock(), _createElementBlock("button", {
                                        key: track.id,
                                        class: _normalizeClass(["mp-track", { active: _unref(current)?.id === track.id }]),
                                        onClick: $event => (playTrack(track, index))
                                      }, [
                                        _createElementVNode("span", _hoisted_107, _toDisplayString(index + 1), 1),
                                        _createElementVNode("span", _hoisted_108, [
                                          (track.cover_url)
                                            ? (_openBlock(), _createElementBlock("img", {
                                                key: 0,
                                                src: coverSrc(track),
                                                alt: "",
                                                loading: "lazy",
                                                onError: hideImg
                                              }, null, 40, _hoisted_109))
                                            : (_openBlock(), _createElementBlock("span", _hoisted_110, "♪"))
                                        ]),
                                        _createElementVNode("span", _hoisted_111, [
                                          _createElementVNode("b", null, _toDisplayString(displayTitle(track)), 1)
                                        ]),
                                        _createElementVNode("span", _hoisted_112, _toDisplayString(track.quality), 1),
                                        _createElementVNode("span", _hoisted_113, _toDisplayString(fmt(track.duration)), 1),
                                        _createElementVNode("span", _hoisted_114, [
                                          _createElementVNode("span", {
                                            class: "mp-track-add",
                                            role: "button",
                                            title: "下一首播放",
                                            onClick: _withModifiers($event => (addTrackToQueue(track, 'next')), ["stop"])
                                          }, [...(_cache[109] || (_cache[109] = [
                                            _createElementVNode("svg", {
                                              class: "mp-svg",
                                              viewBox: "0 0 24 24",
                                              "aria-hidden": "true"
                                            }, [
                                              _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
                                            ], -1)
                                          ]))], 8, _hoisted_115),
                                          _createElementVNode("span", {
                                            class: "mp-track-add",
                                            role: "button",
                                            title: "更多",
                                            onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
                                          }, [...(_cache[110] || (_cache[110] = [
                                            _createElementVNode("svg", {
                                              class: "mp-svg",
                                              viewBox: "0 0 24 24",
                                              "aria-hidden": "true"
                                            }, [
                                              _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
                                            ], -1)
                                          ]))], 8, _hoisted_116)
                                        ])
                                      ], 10, _hoisted_106))
                                    }), 128))
                                  ]))
                                : _createCommentVNode("", true),
                              (folderLoading.value)
                                ? (_openBlock(), _createElementBlock("div", _hoisted_117, "加载中…"))
                                : (!folder.value.dirs.length && !folder.value.tracks.length)
                                  ? (_openBlock(), _createElementBlock("div", _hoisted_118, "这个目录里没有音乐"))
                                  : _createCommentVNode("", true)
                            ], 64))
                          : (localMode.value === 'flat')
                            ? (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                                (localTracks.value.length)
                                  ? (_openBlock(), _createElementBlock("div", _hoisted_119, [
                                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(localTracks.value, (track, index) => {
                                        return (_openBlock(), _createElementBlock("button", {
                                          key: track.id,
                                          class: _normalizeClass(["mp-track", { active: _unref(current)?.id === track.id }]),
                                          onClick: $event => (playTrack(track, index))
                                        }, [
                                          _createElementVNode("span", _hoisted_121, _toDisplayString(index + 1), 1),
                                          _createElementVNode("span", _hoisted_122, [
                                            (track.cover_url)
                                              ? (_openBlock(), _createElementBlock("img", {
                                                  key: 0,
                                                  src: coverSrc(track),
                                                  alt: "",
                                                  loading: "lazy",
                                                  onError: hideImg
                                                }, null, 40, _hoisted_123))
                                              : (_openBlock(), _createElementBlock("span", _hoisted_124, "♪"))
                                          ]),
                                          _createElementVNode("span", _hoisted_125, [
                                            _createElementVNode("b", null, _toDisplayString(displayTitle(track)), 1)
                                          ]),
                                          _createElementVNode("span", _hoisted_126, _toDisplayString(track.quality), 1),
                                          _createElementVNode("span", _hoisted_127, _toDisplayString(fmt(track.duration)), 1),
                                          _createElementVNode("span", _hoisted_128, [
                                            _createElementVNode("span", {
                                              class: "mp-track-add",
                                              role: "button",
                                              title: "下一首播放",
                                              onClick: _withModifiers($event => (addTrackToQueue(track, 'next')), ["stop"])
                                            }, [...(_cache[111] || (_cache[111] = [
                                              _createElementVNode("svg", {
                                                class: "mp-svg",
                                                viewBox: "0 0 24 24",
                                                "aria-hidden": "true"
                                              }, [
                                                _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
                                              ], -1)
                                            ]))], 8, _hoisted_129),
                                            _createElementVNode("span", {
                                              class: "mp-track-add",
                                              role: "button",
                                              title: "更多",
                                              onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
                                            }, [...(_cache[112] || (_cache[112] = [
                                              _createElementVNode("svg", {
                                                class: "mp-svg",
                                                viewBox: "0 0 24 24",
                                                "aria-hidden": "true"
                                              }, [
                                                _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
                                              ], -1)
                                            ]))], 8, _hoisted_130)
                                          ])
                                        ], 10, _hoisted_120))
                                      }), 128))
                                    ]))
                                  : _createCommentVNode("", true),
                                (localTracks.value.length < localTotal.value)
                                  ? (_openBlock(), _createElementBlock("button", {
                                      key: 1,
                                      class: "mp-more",
                                      disabled: localLoading.value,
                                      onClick: loadMoreLocal
                                    }, _toDisplayString(localLoading.value ? '加载中…' : '加载更多'), 9, _hoisted_131))
                                  : _createCommentVNode("", true),
                                (!localTracks.value.length && !localLoading.value)
                                  ? (_openBlock(), _createElementBlock("div", _hoisted_132, "本地曲库为空"))
                                  : _createCommentVNode("", true)
                              ], 64))
                            : (_openBlock(), _createElementBlock("div", _hoisted_133, "请选择上方显示方式"))
                      ], 64))
                    : (view.value === 'netease')
                      ? (_openBlock(), _createElementBlock(_Fragment, { key: 5 }, [
                          (!neteaseLoggedIn.value || neteaseLoginOpen.value)
                            ? (_openBlock(), _createElementBlock("div", _hoisted_134, [
                                _cache[114] || (_cache[114] = _createElementVNode("div", { class: "mp-netease-login-head" }, [
                                  _createElementVNode("h2", null, "登录网易云音乐"),
                                  _createElementVNode("p", null, "登录后可以在线听歌、同步「我喜欢」和歌单；不登录只能搜索试听。")
                                ], -1)),
                                _createElementVNode("div", _hoisted_135, [
                                  _createElementVNode("button", {
                                    class: _normalizeClass({ on: neteaseLoginTab.value === 'qr' }),
                                    onClick: _cache[7] || (_cache[7] = $event => {neteaseLoginTab.value = 'qr'; startQrLogin();})
                                  }, "扫码登录", 2),
                                  _createElementVNode("button", {
                                    class: _normalizeClass({ on: neteaseLoginTab.value === 'sms' }),
                                    onClick: _cache[8] || (_cache[8] = $event => (neteaseLoginTab.value = 'sms'))
                                  }, "短信登录", 2),
                                  _createElementVNode("button", {
                                    class: _normalizeClass({ on: neteaseLoginTab.value === 'cookie' }),
                                    onClick: _cache[9] || (_cache[9] = $event => (neteaseLoginTab.value = 'cookie'))
                                  }, "Cookie", 2)
                                ]),
                                (neteaseLoginTab.value === 'qr')
                                  ? (_openBlock(), _createElementBlock("div", _hoisted_136, [
                                      _createElementVNode("div", _hoisted_137, [
                                        (neteaseQr.value?.url)
                                          ? (_openBlock(), _createElementBlock("img", {
                                              key: 0,
                                              src: qrImageUrl.value,
                                              alt: "网易云登录二维码"
                                            }, null, 8, _hoisted_138))
                                          : (_openBlock(), _createElementBlock("span", _hoisted_139, _toDisplayString(neteaseQrLoading.value ? '生成中…' : '暂无二维码'), 1))
                                      ]),
                                      _createElementVNode("p", _hoisted_140, _toDisplayString(neteaseQrStatus.value), 1),
                                      _createElementVNode("button", {
                                        class: "mp-ghost",
                                        onClick: startQrLogin
                                      }, "刷新二维码")
                                    ]))
                                  : (neteaseLoginTab.value === 'sms')
                                    ? (_openBlock(), _createElementBlock("div", _hoisted_141, [
                                        _withDirectives(_createElementVNode("input", {
                                          "onUpdate:modelValue": _cache[10] || (_cache[10] = $event => ((neteaseSms.value.phone) = $event)),
                                          type: "tel",
                                          placeholder: "手机号",
                                          inputmode: "numeric"
                                        }, null, 512), [
                                          [_vModelText, neteaseSms.value.phone]
                                        ]),
                                        _createElementVNode("div", _hoisted_142, [
                                          _withDirectives(_createElementVNode("input", {
                                            "onUpdate:modelValue": _cache[11] || (_cache[11] = $event => ((neteaseSms.value.captcha) = $event)),
                                            type: "text",
                                            placeholder: "验证码",
                                            inputmode: "numeric"
                                          }, null, 512), [
                                            [_vModelText, neteaseSms.value.captcha]
                                          ]),
                                          _createElementVNode("button", {
                                            class: "mp-ghost",
                                            disabled: neteaseSms.value.sending || neteaseSms.value.countdown > 0,
                                            onClick: sendSmsCode
                                          }, _toDisplayString(neteaseSms.value.countdown > 0 ? `${neteaseSms.value.countdown}s` : '发送验证码'), 9, _hoisted_143)
                                        ]),
                                        _createElementVNode("button", {
                                          class: "mp-primary netease",
                                          disabled: neteaseSms.value.verifying,
                                          onClick: verifySmsCode
                                        }, _toDisplayString(neteaseSms.value.verifying ? '登录中…' : '登录'), 9, _hoisted_144)
                                      ]))
                                    : (_openBlock(), _createElementBlock("div", _hoisted_145, [
                                        _cache[113] || (_cache[113] = _createElementVNode("p", { class: "mp-qr-status" }, "扫码或短信被风控拦截时，可以电脑登录 music.163.com 后复制 Cookie 粘贴到这里。", -1)),
                                        _withDirectives(_createElementVNode("textarea", {
                                          "onUpdate:modelValue": _cache[12] || (_cache[12] = $event => ((neteaseCookieLogin.value.cookie) = $event)),
                                          class: "mp-cookie-input",
                                          rows: "4",
                                          placeholder: "MUSIC_U=xxxx; __csrf=yyyy"
                                        }, null, 512), [
                                          [_vModelText, neteaseCookieLogin.value.cookie]
                                        ]),
                                        _createElementVNode("button", {
                                          class: "mp-primary netease",
                                          disabled: neteaseCookieLogin.value.busy,
                                          onClick: loginByCookie
                                        }, _toDisplayString(neteaseCookieLogin.value.busy ? '登录中…' : '用 Cookie 登录'), 9, _hoisted_146)
                                      ])),
                                (neteaseLoggedIn.value)
                                  ? (_openBlock(), _createElementBlock("button", {
                                      key: 3,
                                      class: "mp-ghost",
                                      onClick: closeNeteaseLogin
                                    }, "返回网易云"))
                                  : _createCommentVNode("", true)
                              ]))
                            : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                                _createElementVNode("div", _hoisted_147, [
                                  _createElementVNode("div", _hoisted_148, [
                                    (netease.value.profile?.avatarUrl)
                                      ? (_openBlock(), _createElementBlock("img", {
                                          key: 0,
                                          src: netease.value.profile.avatarUrl,
                                          alt: "",
                                          onError: hideImg
                                        }, null, 40, _hoisted_149))
                                      : (_openBlock(), _createElementBlock("span", _hoisted_150, _toDisplayString((netease.value.profile?.nickname || '网').slice(0, 1)), 1)),
                                    _createElementVNode("div", null, [
                                      _createElementVNode("b", null, _toDisplayString(netease.value.profile?.nickname || '网易云用户'), 1),
                                      _createElementVNode("i", null, "已登录 · 音质 " + _toDisplayString(neteaseQualityLabel.value), 1)
                                    ])
                                  ]),
                                  _createElementVNode("div", { class: "mp-netease-actions" }, [
                                    _createElementVNode("button", {
                                      class: "mp-ghost",
                                      onClick: openNeteaseLogin
                                    }, "切换账号"),
                                    _createElementVNode("button", {
                                      class: "mp-ghost",
                                      onClick: neteaseLogout
                                    }, "退出")
                                  ])
                                ]),
                                (neteaseLoading.value)
                                  ? (_openBlock(), _createElementBlock("div", _hoisted_151, "加载中…"))
                                  : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                                      _createElementVNode("section", _hoisted_152, [
                                        _cache[116] || (_cache[116] = _createElementVNode("div", { class: "mp-group-head" }, [
                                          _createElementVNode("i", { class: "mp-dot netease" }),
                                          _createTextVNode("推荐")
                                        ], -1)),
                                        _createElementVNode("button", {
                                          class: "mp-daily-card",
                                          onClick: openNeteaseDailyDetail
                                        }, [
                                          _createElementVNode("div", _hoisted_153, [
                                            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(neteaseDaily.value.slice(0, 3), (track) => {
                                              return (_openBlock(), _createElementBlock("img", {
                                                key: track.id,
                                                src: coverSrc(track),
                                                alt: "",
                                                loading: "lazy",
                                                onError: hideImg
                                              }, null, 40, _hoisted_154))
                                            }), 128)),
                                            (!neteaseDaily.value.length)
                                              ? (_openBlock(), _createElementBlock("span", _hoisted_155, "♪"))
                                              : _createCommentVNode("", true)
                                          ]),
                                          _createElementVNode("div", _hoisted_156, [
                                            _cache[115] || (_cache[115] = _createElementVNode("b", null, "每日推荐", -1)),
                                            _createElementVNode("i", null, _toDisplayString(neteaseDaily.value.length ? `${neteaseDaily.value.length} 首 · 按你的口味每日更新` : '暂无推荐，登录后自动生成'), 1)
                                          ]),
                                          _createElementVNode("span", {
                                            class: "mp-daily-play",
                                            role: "button",
                                            title: "播放每日推荐",
                                            onClick: _cache[13] || (_cache[13] = _withModifiers($event => (playNeteaseList(neteaseDaily.value, 0)), ["stop"]))
                                          }, "▶")
                                        ])
                                      ]),
                                      _createElementVNode("section", _hoisted_157, [
                                        _createElementVNode("div", _hoisted_158, [
                                          _cache[117] || (_cache[117] = _createElementVNode("i", { class: "mp-dot netease" }, null, -1)),
                                          _cache[118] || (_cache[118] = _createTextVNode("我的歌单", -1)),
                                          _createElementVNode("span", null, _toDisplayString(neteasePlaylists.value.length), 1)
                                        ]),
                                        _createElementVNode("div", _hoisted_159, [
                                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(neteasePlaylists.value, (item) => {
                                            return (_openBlock(), _createElementBlock("button", {
                                              key: item.id,
                                              class: "mp-playlist-card",
                                              onClick: $event => (openNeteasePlaylist(item))
                                            }, [
                                              _createElementVNode("div", _hoisted_161, [
                                                (item.cover_url)
                                                  ? (_openBlock(), _createElementBlock("img", {
                                                      key: 0,
                                                      src: item.cover_url,
                                                      alt: "",
                                                      loading: "lazy",
                                                      onError: hideImg
                                                    }, null, 40, _hoisted_162))
                                                  : (_openBlock(), _createElementBlock("span", _hoisted_163, "♪"))
                                              ]),
                                              _createElementVNode("b", null, _toDisplayString(item.name), 1),
                                              _createElementVNode("i", null, [
                                                _createTextVNode(_toDisplayString(item.track_count) + " 首", 1),
                                                (Number(item.special_type) === 5)
                                                  ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                                                      _createTextVNode(" · 我喜欢")
                                                    ], 64))
                                                  : _createCommentVNode("", true)
                                              ])
                                            ], 8, _hoisted_160))
                                          }), 128))
                                        ]),
                                        (!neteasePlaylists.value.length)
                                          ? (_openBlock(), _createElementBlock("div", _hoisted_164, "暂无歌单"))
                                          : _createCommentVNode("", true)
                                      ]),
                                      (neteaseLikedTracks.value.length)
                                        ? (_openBlock(), _createElementBlock("section", _hoisted_165, [
                                            _createElementVNode("div", _hoisted_166, [
                                              _cache[119] || (_cache[119] = _createElementVNode("i", { class: "mp-dot netease" }, null, -1)),
                                              _cache[120] || (_cache[120] = _createTextVNode("我喜欢", -1)),
                                              _createElementVNode("span", null, _toDisplayString(neteaseLikedTracks.value.length), 1),
                                              _createElementVNode("button", {
                                                class: "mp-group-play",
                                                onClick: _cache[14] || (_cache[14] = $event => (playNeteaseList(neteaseLikedTracks.value, 0)))
                                              }, "▶ 播放")
                                            ]),
                                            _createElementVNode("div", _hoisted_167, [
                                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(neteaseLikedTracks.value, (track, index) => {
                                                return (_openBlock(), _createElementBlock("div", {
                                                  key: track.id,
                                                  class: _normalizeClass(["mp-track clickable net", { active: _unref(current)?.id === track.id, unavailable: track.unavailable }]),
                                                  onClick: $event => (playNeteaseList(neteaseLikedTracks.value, index))
                                                }, [
                                                  _createElementVNode("span", _hoisted_169, _toDisplayString(index + 1), 1),
                                                  _createElementVNode("span", _hoisted_170, [
                                                    (track.cover_url)
                                                      ? (_openBlock(), _createElementBlock("img", {
                                                          key: 0,
                                                          src: coverSrc(track),
                                                          alt: "",
                                                          loading: "lazy",
                                                          onError: hideImg
                                                        }, null, 40, _hoisted_171))
                                                      : (_openBlock(), _createElementBlock("span", _hoisted_172, "♪"))
                                                  ]),
                                                  _createElementVNode("span", _hoisted_173, [
                                                    _createElementVNode("b", null, _toDisplayString(displayTitle(track)), 1),
                                                    _createElementVNode("i", null, _toDisplayString(track.artist) + " · " + _toDisplayString(track.album), 1)
                                                  ]),
                                                  _createElementVNode("span", _hoisted_174, _toDisplayString(track.quality), 1),
                                                  _createElementVNode("span", _hoisted_175, _toDisplayString(fmt(track.duration)), 1),
                                                  _createElementVNode("span", _hoisted_176, [
                                                    _createElementVNode("span", {
                                                      class: "mp-track-add",
                                                      role: "button",
                                                      title: "下一首播放",
                                                      onClick: _withModifiers($event => (addTrackToQueue(track, 'next')), ["stop"])
                                                    }, [...(_cache[121] || (_cache[121] = [
                                                      _createElementVNode("svg", {
                                                        class: "mp-svg",
                                                        viewBox: "0 0 24 24",
                                                        "aria-hidden": "true"
                                                      }, [
                                                        _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
                                                      ], -1)
                                                    ]))], 8, _hoisted_177),
                                                    _createElementVNode("span", {
                                                      class: "mp-track-add liked",
                                                      role: "button",
                                                      title: "取消网易云喜欢",
                                                      onClick: _withModifiers($event => (toggleNeteaseLike(track)), ["stop"])
                                                    }, [...(_cache[122] || (_cache[122] = [
                                                      _createElementVNode("svg", {
                                                        class: "mp-svg",
                                                        viewBox: "0 0 24 24",
                                                        "aria-hidden": "true"
                                                      }, [
                                                        _createElementVNode("path", { d: "M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" })
                                                      ], -1)
                                                    ]))], 8, _hoisted_178),
                                                    _createElementVNode("span", {
                                                      class: "mp-track-add",
                                                      role: "button",
                                                      title: "添加到歌单",
                                                      onClick: _withModifiers($event => (openPlaylistPicker(track)), ["stop"])
                                                    }, [...(_cache[123] || (_cache[123] = [
                                                      _createElementVNode("svg", {
                                                        class: "mp-svg",
                                                        viewBox: "0 0 24 24",
                                                        "aria-hidden": "true"
                                                      }, [
                                                        _createElementVNode("path", { d: "M3 6h12v2H3V6zm0 5h12v2H3v-2zm0 5h8v2H3v-2zm16-6v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5v4z" })
                                                      ], -1)
                                                    ]))], 8, _hoisted_179),
                                                    _createElementVNode("span", {
                                                      class: "mp-track-add",
                                                      role: "button",
                                                      title: "更多",
                                                      onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
                                                    }, [...(_cache[124] || (_cache[124] = [
                                                      _createElementVNode("svg", {
                                                        class: "mp-svg",
                                                        viewBox: "0 0 24 24",
                                                        "aria-hidden": "true"
                                                      }, [
                                                        _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
                                                      ], -1)
                                                    ]))], 8, _hoisted_180)
                                                  ])
                                                ], 10, _hoisted_168))
                                              }), 128))
                                            ])
                                          ]))
                                        : _createCommentVNode("", true),
                                      (!neteaseDaily.value.length && !neteasePlaylists.value.length && !neteaseLikedTracks.value.length)
                                        ? (_openBlock(), _createElementBlock("div", _hoisted_181, " 暂时没有内容，可以先用顶部搜索找歌 "))
                                        : _createCommentVNode("", true)
                                    ], 64))
                              ], 64))
                        ], 64))
                      : (view.value === 'liked')
                        ? (_openBlock(), _createElementBlock(_Fragment, { key: 6 }, [
                            _createElementVNode("div", _hoisted_182, [
                              _cache[125] || (_cache[125] = _createElementVNode("h2", null, "我的收藏", -1)),
                              _createElementVNode("span", null, _toDisplayString(likedTracks.value.length) + " 首", 1)
                            ]),
                            (likedTracks.value.length)
                              ? (_openBlock(), _createElementBlock("div", _hoisted_183, [
                                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(likedTracks.value, (track, index) => {
                                    return (_openBlock(), _createElementBlock("button", {
                                      key: track.id,
                                      class: _normalizeClass(["mp-track", { active: _unref(current)?.id === track.id }]),
                                      onClick: $event => (playLiked(track, index))
                                    }, [
                                      _createElementVNode("span", _hoisted_185, _toDisplayString(index + 1), 1),
                                      _createElementVNode("span", _hoisted_186, [
                                        (track.cover_url)
                                          ? (_openBlock(), _createElementBlock("img", {
                                              key: 0,
                                              src: coverSrc(track),
                                              alt: "",
                                              loading: "lazy",
                                              onError: hideImg
                                            }, null, 40, _hoisted_187))
                                          : (_openBlock(), _createElementBlock("span", _hoisted_188, "♪"))
                                      ]),
                                      _createElementVNode("span", _hoisted_189, [
                                        _createElementVNode("b", null, _toDisplayString(displayTitle(track)), 1),
                                        _createElementVNode("i", null, _toDisplayString(track.artist) + " · " + _toDisplayString(track.album), 1)
                                      ]),
                                      _createElementVNode("span", _hoisted_190, _toDisplayString(track.quality), 1),
                                      _createElementVNode("span", _hoisted_191, _toDisplayString(fmt(track.duration)), 1),
                                      _createElementVNode("span", _hoisted_192, [
                                        _createElementVNode("span", {
                                          class: "mp-track-add",
                                          role: "button",
                                          title: "下一首播放",
                                          onClick: _withModifiers($event => (addTrackToQueue(track, 'next')), ["stop"])
                                        }, [...(_cache[126] || (_cache[126] = [
                                          _createElementVNode("svg", {
                                            class: "mp-svg",
                                            viewBox: "0 0 24 24",
                                            "aria-hidden": "true"
                                          }, [
                                            _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
                                          ], -1)
                                        ]))], 8, _hoisted_193),
                                        _createElementVNode("span", {
                                          class: "mp-track-add",
                                          role: "button",
                                          title: "更多",
                                          onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
                                        }, [...(_cache[127] || (_cache[127] = [
                                          _createElementVNode("svg", {
                                            class: "mp-svg",
                                            viewBox: "0 0 24 24",
                                            "aria-hidden": "true"
                                          }, [
                                            _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
                                          ], -1)
                                        ]))], 8, _hoisted_194)
                                      ])
                                    ], 10, _hoisted_184))
                                  }), 128))
                                ]))
                              : (likedLoading.value)
                                ? (_openBlock(), _createElementBlock("div", _hoisted_195, "加载中…"))
                                : (_openBlock(), _createElementBlock("div", _hoisted_196, "还没有收藏，点播放栏或播放页的爱心添加"))
                          ], 64))
                        : (view.value === 'artists')
                          ? (_openBlock(), _createElementBlock(_Fragment, { key: 7 }, [
                              _createElementVNode("div", _hoisted_197, [
                                _cache[128] || (_cache[128] = _createElementVNode("h2", null, "艺人", -1)),
                                _createElementVNode("span", null, _toDisplayString(artists.value.length) + " 位", 1)
                              ]),
                              _createElementVNode("div", _hoisted_198, [
                                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(artists.value, (artist) => {
                                  return (_openBlock(), _createElementBlock("div", {
                                    key: artist.artist_key,
                                    class: "mp-artist",
                                    onClick: $event => (playArtist(artist))
                                  }, [
                                    _createElementVNode("div", _hoisted_200, [
                                      (artist.avatar_url || artist.cover_url)
                                        ? (_openBlock(), _createElementBlock("img", {
                                            key: 0,
                                            src: artistAvatarSrc(artist),
                                            alt: "",
                                            loading: "lazy",
                                            onError: $event => (onArtistAvatarError($event, artist))
                                          }, null, 40, _hoisted_201))
                                        : (_openBlock(), _createElementBlock("span", _hoisted_202, _toDisplayString((artist.name || '?').slice(0, 1)), 1))
                                    ]),
                                    _createElementVNode("div", _hoisted_203, _toDisplayString(artist.name), 1),
                                    _createElementVNode("div", _hoisted_204, _toDisplayString(artist.track_count || 0) + " 首 · " + _toDisplayString(artist.album_count) + " 张专辑", 1)
                                  ], 8, _hoisted_199))
                                }), 128))
                              ]),
                              (!artists.value.length && !loading.value)
                                ? (_openBlock(), _createElementBlock("div", _hoisted_205, "暂无艺人数据"))
                                : _createCommentVNode("", true)
                            ], 64))
                          : (_openBlock(), _createElementBlock(_Fragment, { key: 8 }, [
                              (view.value === 'discover' && albums.value.length)
                                ? (_openBlock(), _createElementBlock("section", {
                                    key: 0,
                                    class: "mp-hero",
                                    style: _normalizeStyle(heroStyle.value),
                                    onClick: _cache[16] || (_cache[16] = $event => (openAlbum(albums.value[0])))
                                  }, [
                                    _createElementVNode("img", {
                                      class: "mp-hero-cover",
                                      src: coverSrc(albums.value[0]),
                                      alt: "",
                                      onError: hideImg
                                    }, null, 40, _hoisted_206),
                                    _createElementVNode("div", _hoisted_207, [
                                      _cache[129] || (_cache[129] = _createElementVNode("span", { class: "mp-tag" }, "最近添加", -1)),
                                      _createElementVNode("h1", null, _toDisplayString(albums.value[0].title), 1),
                                      _createElementVNode("p", null, _toDisplayString(albums.value[0].album_artist || '未知艺人') + " · " + _toDisplayString(albums.value[0].track_count) + " 首 · " + _toDisplayString(albums.value[0].year || '—'), 1),
                                      _createElementVNode("button", {
                                        class: "mp-primary",
                                        onClick: _cache[15] || (_cache[15] = _withModifiers($event => (playAlbum(albums.value[0])), ["stop"]))
                                      }, "▶ 立即播放")
                                    ])
                                  ], 4))
                                : _createCommentVNode("", true),
                              _createElementVNode("div", _hoisted_208, [
                                _createElementVNode("h2", null, _toDisplayString(view.value === 'discover' ? '最近添加' : '全部专辑'), 1),
                                _createElementVNode("span", null, "共 " + _toDisplayString(total.value) + " 张", 1)
                              ]),
                              _createElementVNode("div", _hoisted_209, [
                                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(albums.value, (album) => {
                                  return (_openBlock(), _createElementBlock("article", {
                                    key: album.album_key,
                                    class: "mp-card",
                                    onClick: $event => (openAlbum(album))
                                  }, [
                                    _createElementVNode("div", _hoisted_211, [
                                      (album.cover_url)
                                        ? (_openBlock(), _createElementBlock("img", {
                                            key: 0,
                                            src: coverSrc(album),
                                            alt: "",
                                            loading: "lazy",
                                            onError: hideImg
                                          }, null, 40, _hoisted_212))
                                        : _createCommentVNode("", true),
                                      _createElementVNode("span", _hoisted_213, _toDisplayString(album.year || '—'), 1),
                                      _createElementVNode("button", {
                                        class: "mp-card-play",
                                        onClick: _withModifiers($event => (playAlbum(album)), ["stop"])
                                      }, "▶", 8, _hoisted_214)
                                    ]),
                                    _createElementVNode("div", _hoisted_215, _toDisplayString(album.title), 1),
                                    _createElementVNode("div", _hoisted_216, _toDisplayString(album.album_artist || '未知艺人') + " · " + _toDisplayString(album.track_count) + " 首", 1)
                                  ], 8, _hoisted_210))
                                }), 128))
                              ]),
                              (hasMore.value)
                                ? (_openBlock(), _createElementBlock("button", {
                                    key: 1,
                                    class: "mp-more",
                                    onClick: loadMore
                                  }, "加载更多"))
                                : _createCommentVNode("", true),
                              (!albums.value.length && !loading.value)
                                ? (_openBlock(), _createElementBlock("div", _hoisted_217, " 曲库为空：请在插件设置里添加本地音乐目录，然后点击「立即扫描」。 "))
                                : _createCommentVNode("", true)
                            ], 64)),
          (loading.value)
            ? (_openBlock(), _createElementBlock("div", _hoisted_218, "加载中…"))
            : _createCommentVNode("", true)
        ], 512)
      ])
    ]),
    _createElementVNode("div", {
      class: _normalizeClass(["mp-player", { 'side-collapsed': sideCollapsed.value }])
    }, [
      _createElementVNode("div", {
        class: "mp-player-left",
        onClick: onPlayerLeftClick
      }, [
        _createElementVNode("div", _hoisted_219, [
          (_unref(current))
            ? (_openBlock(), _createElementBlock("img", {
                key: 0,
                src: coverSrc(_unref(current)),
                alt: "",
                onError: hideImg
              }, null, 40, _hoisted_220))
            : _createCommentVNode("", true)
        ]),
        _createElementVNode("div", _hoisted_221, [
          _createElementVNode("b", _hoisted_222, [
            _withDirectives((_openBlock(), _createElementBlock("span", _hoisted_223, [
              _createTextVNode(_toDisplayString(_unref(current)?.title || '未在播放'), 1),
              (_unref(current)?.title_zh)
                ? (_openBlock(), _createElementBlock("span", _hoisted_224, " · " + _toDisplayString(_unref(current).title_zh), 1))
                : _createCommentVNode("", true)
            ])), [
              [_unref(vMarquee)]
            ])
          ]),
          _createElementVNode("i", null, _toDisplayString(barSubtitle.value), 1)
        ]),
        _createElementVNode("button", {
          class: _normalizeClass(["mp-icon mp-fav-left", { liked: isLiked.value }]),
          title: "我喜欢",
          onClick: _withModifiers(toggleLike, ["stop"])
        }, [...(_cache[130] || (_cache[130] = [
          _createElementVNode("svg", {
            class: "mp-svg",
            viewBox: "0 0 24 24",
            "aria-hidden": "true"
          }, [
            _createElementVNode("path", { d: "M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" })
          ], -1)
        ]))], 2)
      ]),
      _createElementVNode("div", _hoisted_225, [
        _createElementVNode("div", _hoisted_226, [
          _createElementVNode("button", {
            class: "mp-icon",
            title: "上一首",
            onClick: prev$1
          }, [...(_cache[131] || (_cache[131] = [
            _createElementVNode("svg", {
              class: "mp-svg",
              viewBox: "0 0 24 24",
              "aria-hidden": "true"
            }, [
              _createElementVNode("path", { d: "M6 5h2v14H6zM19 5.5v13L9 12z" })
            ], -1)
          ]))]),
          _createElementVNode("button", {
            class: "mp-play",
            title: activePlaying.value ? '暂停' : '播放',
            onClick: togglePlay
          }, [
            (activePlaying.value)
              ? (_openBlock(), _createElementBlock("svg", _hoisted_228, [...(_cache[132] || (_cache[132] = [
                  _createElementVNode("path", { d: "M7 5h4v14H7zM13 5h4v14h-4z" }, null, -1)
                ]))]))
              : (_openBlock(), _createElementBlock("svg", _hoisted_229, [...(_cache[133] || (_cache[133] = [
                  _createElementVNode("path", { d: "M8 5.5v13L19 12z" }, null, -1)
                ]))]))
          ], 8, _hoisted_227),
          _createElementVNode("button", {
            class: "mp-icon",
            title: "下一首",
            disabled: !_unref(canNext),
            onClick: next$1
          }, [...(_cache[134] || (_cache[134] = [
            _createElementVNode("svg", {
              class: "mp-svg",
              viewBox: "0 0 24 24",
              "aria-hidden": "true"
            }, [
              _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
            ], -1)
          ]))], 8, _hoisted_230)
        ]),
        _createElementVNode("div", _hoisted_231, [
          _createElementVNode("div", _hoisted_232, [
            _createElementVNode("span", null, _toDisplayString(fmt(displayProgress.value)), 1),
            _createElementVNode("div", {
              class: "mp-bar",
              onPointerdown: _withModifiers(startSeek, ["prevent"]),
              onPointermove: moveSeek,
              onPointerup: endSeek,
              onPointercancel: cancelSeek
            }, [
              _createElementVNode("div", {
                class: "mp-bar-buffer",
                style: _normalizeStyle({ width: bufferedPct.value + '%' })
              }, null, 4),
              _createElementVNode("div", {
                class: "mp-bar-fill",
                style: _normalizeStyle({ width: displayProgressPct.value + '%' })
              }, null, 4),
              _createElementVNode("i", {
                class: "mp-bar-thumb",
                style: _normalizeStyle({ left: displayProgressPct.value + '%' })
              }, null, 4)
            ], 32),
            _createElementVNode("span", null, _toDisplayString(fmt(_unref(duration))), 1)
          ])
        ])
      ]),
      _createElementVNode("div", _hoisted_233, [
        _createElementVNode("button", {
          class: "mp-icon",
          title: "停止并清空播放",
          onClick: _withModifiers(clearCurrent, ["stop"])
        }, [...(_cache[135] || (_cache[135] = [
          _createElementVNode("svg", {
            class: "mp-svg",
            viewBox: "0 0 24 24",
            "aria-hidden": "true"
          }, [
            _createElementVNode("path", { d: "M6 6h12v12H6z" })
          ], -1)
        ]))]),
        _createElementVNode("button", {
          class: "mp-icon",
          title: playModeTitle.value,
          onClick: _withModifiers(cyclePlayMode, ["stop"])
        }, [
          (_openBlock(), _createElementBlock("svg", _hoisted_235, [
            _createElementVNode("path", { d: playModePath.value }, null, 8, _hoisted_236)
          ]))
        ], 8, _hoisted_234),
        _createElementVNode("div", _hoisted_237, [
          _createElementVNode("button", {
            class: _normalizeClass(["mp-icon", { 'cast-on': castOutput.value === 'device', on: barCastOpen.value }]),
            title: "播放输出",
            onClick: _withModifiers(toggleBarCast, ["stop"])
          }, [...(_cache[136] || (_cache[136] = [
            _createElementVNode("svg", {
              class: "mp-svg",
              viewBox: "0 0 24 24",
              "aria-hidden": "true"
            }, [
              _createElementVNode("path", { d: "M1 18v3h3a3 3 0 0 0-3-3zm0-4v2a7 7 0 0 1 7 7h2a9 9 0 0 0-9-9zm0-4v2a11 11 0 0 1 11 11h2A13 13 0 0 0 1 10zm20-7H3a2 2 0 0 0-2 2v3h2V5h18v14h-7v2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" })
            ], -1)
          ]))], 2),
          (barCastOpen.value)
            ? (_openBlock(), _createElementBlock("div", {
                key: 0,
                class: "mp-bar-cast-pop",
                onClick: _cache[17] || (_cache[17] = _withModifiers(() => {}, ["stop"]))
              }, [
                _createElementVNode("div", _hoisted_238, [
                  _cache[137] || (_cache[137] = _createElementVNode("b", null, "播放输出", -1)),
                  _createElementVNode("button", {
                    disabled: castScanning.value,
                    onClick: _withModifiers(refreshCastDevices, ["stop"])
                  }, _toDisplayString(castScanning.value ? '搜索中…' : '刷新 ↻'), 9, _hoisted_239)
                ]),
                _createElementVNode("button", {
                  class: _normalizeClass(["mp-cast-item", { on: castOutput.value === 'web' }]),
                  onClick: chooseWebOutput
                }, [
                  _cache[138] || (_cache[138] = _createElementVNode("i", { class: "mp-cast-radio" }, null, -1)),
                  _cache[139] || (_cache[139] = _createElementVNode("span", null, "网页播放", -1)),
                  (castOutput.value === 'web')
                    ? (_openBlock(), _createElementBlock("em", _hoisted_240, "当前"))
                    : _createCommentVNode("", true)
                ], 2),
                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(castDevices.value, (item) => {
                  return (_openBlock(), _createElementBlock("button", {
                    key: item.udn || item.location,
                    class: _normalizeClass(["mp-cast-item", { on: castDevice.value?.udn === item.udn, offline: item.online === false }]),
                    onClick: $event => (chooseCastDevice(item))
                  }, [
                    _cache[140] || (_cache[140] = _createElementVNode("i", { class: "mp-cast-radio" }, null, -1)),
                    _createElementVNode("span", null, _toDisplayString(item.name), 1),
                    _createElementVNode("em", null, _toDisplayString(item.online === false ? '离线' : item.model), 1),
                    _createElementVNode("span", {
                      class: "mp-cast-info",
                      role: "button",
                      title: "设备支持的格式",
                      onClick: _withModifiers($event => (openCastInfo(item)), ["stop"])
                    }, "i", 8, _hoisted_242)
                  ], 10, _hoisted_241))
                }), 128)),
                (!castDevices.value.length)
                  ? (_openBlock(), _createElementBlock("div", _hoisted_243, _toDisplayString(castScanning.value ? '正在搜索设备…' : '未发现 DLNA 设备，点刷新重试'), 1))
                  : _createCommentVNode("", true)
              ]))
            : _createCommentVNode("", true)
        ]),
        _createElementVNode("div", {
          class: "mp-volume",
          onWheel: _withModifiers(onVolumeWheel, ["prevent"])
        }, [
          _createElementVNode("button", {
            class: _normalizeClass(["mp-icon", { muted: isMuted.value, on: volOpen.value }]),
            title: volumeTitle.value,
            onClick: _cache[18] || (_cache[18] = _withModifiers($event => (onVolumeButtonClick('bar')), ["stop"]))
          }, [
            (_openBlock(), _createElementBlock("svg", _hoisted_245, [
              (isMuted.value)
                ? (_openBlock(), _createElementBlock("path", _hoisted_246))
                : (_unref(volume) < 0.35)
                  ? (_openBlock(), _createElementBlock("path", _hoisted_247))
                  : (_openBlock(), _createElementBlock("path", _hoisted_248))
            ]))
          ], 10, _hoisted_244),
          _withDirectives(_createElementVNode("div", {
            class: "mp-vol-pop",
            onClick: _cache[21] || (_cache[21] = _withModifiers(() => {}, ["stop"]))
          }, [
            _createElementVNode("button", {
              class: "mp-vol-mute",
              title: isMuted.value ? '取消静音' : '静音',
              onClick: _withModifiers(toggleMute, ["stop"])
            }, [
              (_openBlock(), _createElementBlock("svg", _hoisted_250, [
                (isMuted.value)
                  ? (_openBlock(), _createElementBlock("path", _hoisted_251))
                  : (_openBlock(), _createElementBlock("path", _hoisted_252))
              ]))
            ], 8, _hoisted_249),
            _createElementVNode("span", _hoisted_253, _toDisplayString(Math.round(volumePct.value)) + "%", 1),
            _createElementVNode("button", {
              class: "mp-vol-step",
              onClick: _cache[19] || (_cache[19] = _withModifiers($event => (nudgeVolume(0.05)), ["stop"]))
            }, "+"),
            _createElementVNode("div", {
              ref_key: "volTrack",
              ref: volTrack,
              class: "mp-vol-track",
              onPointerdown: startVolumeDrag
            }, [
              _createElementVNode("div", {
                class: "mp-vol-fill",
                style: _normalizeStyle({ height: volumePct.value + '%' })
              }, null, 4)
            ], 544),
            _createElementVNode("button", {
              class: "mp-vol-step",
              onClick: _cache[20] || (_cache[20] = _withModifiers($event => (nudgeVolume(-0.05)), ["stop"]))
            }, "−")
          ], 512), [
            [_vShow, volOpen.value]
          ])
        ], 32),
        _createElementVNode("button", {
          class: _normalizeClass(["mp-icon mp-lyric-bar", { on: lyricsOpen.value }]),
          title: "歌词",
          onClick: _cache[22] || (_cache[22] = _withModifiers($event => {lyricsOpen.value = true; openNowPlaying();}, ["stop"]))
        }, [...(_cache[141] || (_cache[141] = [
          _createElementVNode("svg", {
            class: "mp-svg",
            viewBox: "0 0 24 24",
            "aria-hidden": "true"
          }, [
            _createElementVNode("path", { d: "M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.8L5 20.6V17H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2 4h12v1.8H6V9zm0 4h8v1.8H6V13z" })
          ], -1)
        ]))], 2),
        _createElementVNode("button", {
          class: _normalizeClass(["mp-icon mp-queue-bar", { on: queueOpen.value }]),
          title: "播放列表",
          onClick: _cache[23] || (_cache[23] = $event => (queueOpen.value = !queueOpen.value))
        }, [...(_cache[142] || (_cache[142] = [
          _createElementVNode("svg", {
            class: "mp-svg",
            viewBox: "0 0 24 24",
            "aria-hidden": "true"
          }, [
            _createElementVNode("path", { d: "M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zm14-8v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5z" })
          ], -1)
        ]))], 2),
        (isNeteaseTrack(_unref(current)))
          ? (_openBlock(), _createElementBlock("button", {
              key: 0,
              class: _normalizeClass(["mp-icon mp-quality-btn mp-quality-bar", { on: qualityBusy.value }]),
              disabled: qualityBusy.value,
              title: `网易云音质：${neteaseQualityLabel.value}（点击选择）`,
              onClick: _cache[24] || (_cache[24] = _withModifiers($event => (openQualityMenu($event)), ["stop"]))
            }, [
              _createElementVNode("span", _hoisted_255, _toDisplayString(neteaseQualityShort.value), 1)
            ], 10, _hoisted_254))
          : _createCommentVNode("", true),
        _createElementVNode("button", {
          class: _normalizeClass(["mp-icon mp-more-bar", { on: trackMenuOpen.value && trackMenuTrack.value?.id === _unref(current)?.id }]),
          title: "更多",
          onClick: _cache[25] || (_cache[25] = _withModifiers($event => (toggleTrackMenu(_unref(current), $event, 'player')), ["stop"]))
        }, [...(_cache[143] || (_cache[143] = [
          _createElementVNode("svg", {
            class: "mp-svg",
            viewBox: "0 0 24 24",
            "aria-hidden": "true"
          }, [
            _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
          ], -1)
        ]))], 2),
        _createElementVNode("button", {
          class: _normalizeClass(["mp-icon mp-fav-right", { liked: isLiked.value }]),
          title: "我喜欢",
          onClick: _withModifiers(toggleLike, ["stop"])
        }, [...(_cache[144] || (_cache[144] = [
          _createElementVNode("svg", {
            class: "mp-svg",
            viewBox: "0 0 24 24",
            "aria-hidden": "true"
          }, [
            _createElementVNode("path", { d: "M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" })
          ], -1)
        ]))], 2),
        (_unref(current) && !isNeteaseTrack(_unref(current)))
          ? (_openBlock(), _createElementBlock("span", _hoisted_256, _toDisplayString(formatQuality(_unref(current))), 1))
          : _createCommentVNode("", true)
      ]),
      _createElementVNode("button", {
        class: "mp-side-toggle",
        title: sideCollapsed.value ? '展开参数面板' : '收起参数面板',
        onClick: _withModifiers(toggleSidePlayer, ["stop"])
      }, [
        (_openBlock(), _createElementBlock("svg", _hoisted_258, [
          _createElementVNode("path", {
            d: sideCollapsed.value ? 'M8.6 16.6 10 18l6-6-6-6-1.4 1.4L13.2 12z' : 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z'
          }, null, 8, _hoisted_259)
        ]))
      ], 8, _hoisted_257)
    ], 2),
    _createElementVNode("div", {
      class: _normalizeClass(["mp-np", { open: npOpen.value, compact: npCompact.value }])
    }, [
      _createElementVNode("div", {
        class: "mp-np-bg",
        style: _normalizeStyle(npStyle.value)
      }, null, 4),
      _cache[172] || (_cache[172] = _createElementVNode("div", { class: "mp-np-veil" }, null, -1)),
      _createElementVNode("div", _hoisted_260, [
        _createElementVNode("button", {
          class: "mp-round",
          title: "收起",
          onClick: _cache[26] || (_cache[26] = $event => (npOpen.value = false))
        }, [...(_cache[145] || (_cache[145] = [
          _createElementVNode("svg", {
            class: "mp-svg",
            viewBox: "0 0 24 24",
            "aria-hidden": "true"
          }, [
            _createElementVNode("path", { d: "M6 9l6 6 6-6-1.4-1.4L12 12.2 7.4 7.6z" })
          ], -1)
        ]))])
      ]),
      _createElementVNode("div", _hoisted_261, [
        _createElementVNode("div", {
          class: _normalizeClass(["mp-stage", 'fx-' + effect.value])
        }, [
          _createElementVNode("div", {
            class: "mp-stage-blur",
            style: _normalizeStyle(npStyle.value)
          }, null, 4),
          (effect.value === 'art')
            ? (_openBlock(), _createElementBlock("div", _hoisted_262, [
                (_unref(current))
                  ? (_openBlock(), _createElementBlock("img", {
                      key: 0,
                      src: coverSrc(_unref(current)),
                      alt: "",
                      onError: hideImg
                    }, null, 40, _hoisted_263))
                  : _createCommentVNode("", true)
              ]))
            : _createCommentVNode("", true),
          (effect.value === 'vinyl')
            ? (_openBlock(), _createElementBlock("div", {
                key: 1,
                class: _normalizeClass(["mp-vinyl", { run: activePlaying.value }])
              }, [
                _createElementVNode("div", _hoisted_264, [
                  (_unref(current))
                    ? (_openBlock(), _createElementBlock("img", {
                        key: 0,
                        src: coverSrc(_unref(current)),
                        alt: "",
                        onError: hideImg
                      }, null, 40, _hoisted_265))
                    : _createCommentVNode("", true)
                ]),
                _cache[146] || (_cache[146] = _createElementVNode("i", { class: "mp-vinyl-hole" }, null, -1))
              ], 2))
            : _createCommentVNode("", true),
          (effect.value === 'vinyl')
            ? (_openBlock(), _createElementBlock("div", {
                key: 2,
                class: _normalizeClass(["mp-tonearm", { down: activePlaying.value }]),
                style: _normalizeStyle(tonearmStyle.value)
              }, [...(_cache[147] || (_cache[147] = [
                _createElementVNode("i", { class: "mp-tonearm-base" }, null, -1),
                _createElementVNode("i", { class: "mp-tonearm-bar" }, null, -1),
                _createElementVNode("i", { class: "mp-tonearm-head" }, null, -1)
              ]))], 6))
            : _createCommentVNode("", true),
          _withDirectives(_createElementVNode("canvas", {
            ref_key: "fxCanvas",
            ref: fxCanvas,
            class: "mp-fx"
          }, null, 512), [
            [_vShow, effect.value === 'bars' || effect.value === 'vu']
          ])
        ], 2),
        _createElementVNode("div", _hoisted_266, [
          _createElementVNode("div", _hoisted_267, [
            _createElementVNode("div", _hoisted_268, [
              _createElementVNode("h2", _hoisted_269, [
                _withDirectives((_openBlock(), _createElementBlock("span", _hoisted_270, [
                  _createTextVNode(_toDisplayString(_unref(current)?.title || '未在播放'), 1),
                  (_unref(current)?.title_zh)
                    ? (_openBlock(), _createElementBlock("span", _hoisted_271, " · " + _toDisplayString(_unref(current).title_zh), 1))
                    : _createCommentVNode("", true)
                ])), [
                  [_unref(vMarquee)]
                ])
              ]),
              _createElementVNode("p", _hoisted_272, _toDisplayString(_unref(current)?.artist) + " · " + _toDisplayString(_unref(current)?.album), 1),
              (npMeta.value.length || playbackBadge.value || lyricSource.value)
                ? (_openBlock(), _createElementBlock("div", _hoisted_273, [
                    (sourceBadge.value)
                      ? (_openBlock(), _createElementBlock("span", {
                          key: 0,
                          class: _normalizeClass(["mp-source", { netease: isNeteaseTrack(_unref(current)) }])
                        }, _toDisplayString(sourceBadge.value), 3))
                      : _createCommentVNode("", true),
                    (playbackBadge.value)
                      ? (_openBlock(), _createElementBlock("span", {
                          key: 1,
                          class: _normalizeClass(["mp-playmode netease", { transcoding: playbackTranscoding.value }])
                        }, _toDisplayString(playbackBadge.value), 3))
                      : _createCommentVNode("", true),
                    (lyricSource.value)
                      ? (_openBlock(), _createElementBlock("span", _hoisted_274, _toDisplayString(lyricSource.value), 1))
                      : _createCommentVNode("", true),
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(npMeta.value, (item) => {
                      return (_openBlock(), _createElementBlock("span", { key: item }, _toDisplayString(item), 1))
                    }), 128))
                  ]))
                : _createCommentVNode("", true)
            ])
          ]),
          (lyricsOpen.value)
            ? (_openBlock(), _createElementBlock("div", {
                key: 0,
                class: "mp-amll",
                style: _normalizeStyle(amllStyle.value)
              }, [
                (lyricLines.value.length)
                  ? (_openBlock(), _createElementBlock("div", {
                      key: 0,
                      ref_key: "lyricViewRef",
                      ref: lyricViewRef,
                      class: "mp-lyric-view"
                    }, [
                      _createElementVNode("div", {
                        class: "mp-lyric-track",
                        style: _normalizeStyle(lyricTrackStyle.value)
                      }, [
                        (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(lyricLines.value, (line, index, ___, _cached) => {
                          const _memo = ([line, index === activeLyricIndex.value, index < activeLyricIndex.value]);
                          if (_cached && _cached.el && _cached.key === (index) && _isMemoSame(_cached, _memo)) return _cached
                          const _item = (_openBlock(), _createElementBlock("div", {
                            key: index,
                            "data-lyric-index": index,
                            class: _normalizeClass(["mp-lyric-line", { active: index === activeLyricIndex.value, past: index < activeLyricIndex.value }]),
                            onClick: $event => (onLyricClick(index))
                          }, [
                            _createElementVNode("div", _hoisted_275, _toDisplayString(line.text), 1),
                            (line.translated)
                              ? (_openBlock(), _createElementBlock("div", _hoisted_276, _toDisplayString(line.translated), 1))
                              : _createCommentVNode("", true)
                          ], 10, ["data-lyric-index", "onClick"]));
                          _item.memo = _memo;
                          return _item
                        }, _cache, 27), 128))
                      ], 4)
                    ], 512))
                  : (_openBlock(), _createElementBlock("div", _hoisted_277, "暂无歌词"))
              ], 4))
            : _createCommentVNode("", true)
        ])
      ]),
      _createElementVNode("div", _hoisted_278, [
        _createElementVNode("div", _hoisted_279, [
          _createElementVNode("div", _hoisted_280, [
            _createElementVNode("span", null, _toDisplayString(fmt(displayProgress.value)), 1),
            _createElementVNode("div", {
              class: "mp-bar",
              onPointerdown: _withModifiers(startSeek, ["prevent"]),
              onPointermove: moveSeek,
              onPointerup: endSeek,
              onPointercancel: cancelSeek
            }, [
              _createElementVNode("div", {
                class: "mp-bar-buffer",
                style: _normalizeStyle({ width: bufferedPct.value + '%' })
              }, null, 4),
              _createElementVNode("div", {
                class: "mp-bar-fill",
                style: _normalizeStyle({ width: displayProgressPct.value + '%' })
              }, null, 4),
              _createElementVNode("i", {
                class: "mp-bar-thumb",
                style: _normalizeStyle({ left: displayProgressPct.value + '%' })
              }, null, 4)
            ], 32),
            _createElementVNode("span", null, _toDisplayString(fmt(_unref(duration))), 1)
          ]),
          _createElementVNode("button", {
            class: _normalizeClass(["mp-icon mp-np-collapse", { on: npCompact.value }]),
            title: npCompact.value ? '展开播放页' : '收起播放页',
            onClick: _withModifiers(toggleNpCompact, ["stop"])
          }, [
            (_openBlock(), _createElementBlock("svg", _hoisted_282, [
              _createElementVNode("path", {
                d: npCompact.value ? 'M7.4 14.6 6 13l6-6 6 6-1.4 1.4L12 9.8z' : 'M7.4 9.4 6 11l6 6 6-6-1.4-1.6L12 14.2z'
              }, null, 8, _hoisted_283)
            ]))
          ], 10, _hoisted_281)
        ]),
        _createElementVNode("div", _hoisted_284, [
          _createElementVNode("div", _hoisted_285, [
            (isNeteaseTrack(_unref(current)))
              ? (_openBlock(), _createElementBlock("button", {
                  key: 0,
                  class: _normalizeClass(["mp-icon mp-quality-btn", { on: qualityBusy.value }]),
                  disabled: qualityBusy.value,
                  title: `网易云音质：${neteaseQualityLabel.value}（点击选择）`,
                  onClick: _cache[29] || (_cache[29] = _withModifiers($event => (openQualityMenu($event)), ["stop"]))
                }, [
                  _createElementVNode("span", _hoisted_287, _toDisplayString(neteaseQualityShort.value), 1)
                ], 10, _hoisted_286))
              : _createCommentVNode("", true),
            _createElementVNode("div", _hoisted_288, [
              _createElementVNode("button", {
                class: _normalizeClass(["mp-icon", { on: lyricsOpen.value || lyricPanelOpen.value }]),
                title: "歌词",
                onClick: toggleLyricPanel
              }, [...(_cache[148] || (_cache[148] = [
                _createElementVNode("svg", {
                  class: "mp-svg",
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true"
                }, [
                  _createElementVNode("path", { d: "M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.8L5 20.6V17H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2 4h12v1.8H6V9zm0 4h8v1.8H6V13z" })
                ], -1)
              ]))], 2),
              (lyricPanelOpen.value)
                ? (_openBlock(), _createElementBlock("div", _hoisted_289, [
                    _createElementVNode("div", _hoisted_290, [
                      _createElementVNode("button", {
                        class: _normalizeClass(["mp-lyric-toggle", { on: lyricsOpen.value }]),
                        onClick: _cache[30] || (_cache[30] = $event => (lyricsOpen.value = !lyricsOpen.value))
                      }, _toDisplayString(lyricsOpen.value ? '隐藏歌词' : '显示歌词'), 3)
                    ]),
                    _createElementVNode("div", _hoisted_291, [
                      _cache[149] || (_cache[149] = _createElementVNode("span", null, "主歌词", -1)),
                      _withDirectives(_createElementVNode("input", {
                        "onUpdate:modelValue": _cache[31] || (_cache[31] = $event => ((lyricStyle.value.fontSize) = $event)),
                        type: "range",
                        min: "12",
                        max: "40"
                      }, null, 512), [
                        [
                          _vModelText,
                          lyricStyle.value.fontSize,
                          void 0,
                          { number: true }
                        ]
                      ]),
                      _createElementVNode("b", null, _toDisplayString(lyricStyle.value.fontSize) + "px", 1),
                      _withDirectives(_createElementVNode("input", {
                        "onUpdate:modelValue": _cache[32] || (_cache[32] = $event => ((lyricStyle.value.color) = $event)),
                        type: "color"
                      }, null, 512), [
                        [_vModelText, lyricStyle.value.color]
                      ])
                    ]),
                    _createElementVNode("div", _hoisted_292, [
                      (_openBlock(), _createElementBlock(_Fragment, null, _renderList(LYRIC_COLOR_PRESETS, (color) => {
                        return _createElementVNode("button", {
                          key: 'bar-main' + color,
                          class: _normalizeClass(["mp-lyric-swatch", { on: lyricStyle.value.color === color }]),
                          style: _normalizeStyle({ background: color }),
                          onClick: $event => (lyricStyle.value.color = color)
                        }, null, 14, _hoisted_293)
                      }), 64))
                    ]),
                    _createElementVNode("div", _hoisted_294, [
                      _cache[150] || (_cache[150] = _createElementVNode("span", null, "翻译", -1)),
                      _withDirectives(_createElementVNode("input", {
                        "onUpdate:modelValue": _cache[33] || (_cache[33] = $event => ((lyricStyle.value.translationSize) = $event)),
                        type: "range",
                        min: "10",
                        max: "32"
                      }, null, 512), [
                        [
                          _vModelText,
                          lyricStyle.value.translationSize,
                          void 0,
                          { number: true }
                        ]
                      ]),
                      _createElementVNode("b", null, _toDisplayString(lyricStyle.value.translationSize) + "px", 1),
                      _withDirectives(_createElementVNode("input", {
                        "onUpdate:modelValue": _cache[34] || (_cache[34] = $event => ((lyricStyle.value.translationColor) = $event)),
                        type: "color"
                      }, null, 512), [
                        [_vModelText, lyricStyle.value.translationColor]
                      ])
                    ]),
                    _createElementVNode("div", _hoisted_295, [
                      (_openBlock(), _createElementBlock(_Fragment, null, _renderList(LYRIC_COLOR_PRESETS, (color) => {
                        return _createElementVNode("button", {
                          key: 'bar-sub' + color,
                          class: _normalizeClass(["mp-lyric-swatch", { on: lyricStyle.value.translationColor === color }]),
                          style: _normalizeStyle({ background: color }),
                          onClick: $event => (lyricStyle.value.translationColor = color)
                        }, null, 14, _hoisted_296)
                      }), 64))
                    ]),
                    (!isNeteaseTrack(_unref(current)))
                      ? (_openBlock(), _createElementBlock("div", _hoisted_297, [
                          _cache[151] || (_cache[151] = _createElementVNode("span", null, "来源", -1)),
                          _createElementVNode("div", _hoisted_298, [
                            _createElementVNode("button", {
                              class: _normalizeClass({ on: lyricSourceMode.value === 'auto' }),
                              onClick: _cache[35] || (_cache[35] = $event => (setLyricSourceMode('auto')))
                            }, "自动", 2),
                            _createElementVNode("button", {
                              class: _normalizeClass({ on: lyricSourceMode.value === 'local' }),
                              onClick: _cache[36] || (_cache[36] = $event => (setLyricSourceMode('local')))
                            }, "本地", 2),
                            _createElementVNode("button", {
                              class: _normalizeClass({ on: lyricSourceMode.value === 'online' }),
                              onClick: _cache[37] || (_cache[37] = $event => (setLyricSourceMode('online')))
                            }, "在线", 2)
                          ])
                        ]))
                      : _createCommentVNode("", true),
                    _createElementVNode("div", _hoisted_299, [
                      _cache[152] || (_cache[152] = _createElementVNode("span", null, "同步", -1)),
                      _createElementVNode("div", _hoisted_300, [
                        _createElementVNode("button", {
                          onClick: _cache[38] || (_cache[38] = $event => (nudgeLyricOffset(500)))
                        }, "提前"),
                        _createElementVNode("b", {
                          class: _normalizeClass(["mp-lyric-sync-num", { off: !activeLyricOffset.value }])
                        }, _toDisplayString(lyricOffsetLabel.value), 3),
                        _createElementVNode("button", {
                          onClick: _cache[39] || (_cache[39] = $event => (nudgeLyricOffset(-500)))
                        }, "延后"),
                        (activeLyricOffset.value)
                          ? (_openBlock(), _createElementBlock("button", {
                              key: 0,
                              class: "reset",
                              onClick: resetLyricOffset
                            }, "重置"))
                          : _createCommentVNode("", true)
                      ])
                    ]),
                    (lyricOverlaySupported.value)
                      ? (_openBlock(), _createElementBlock("div", _hoisted_301, [
                          _cache[153] || (_cache[153] = _createElementVNode("span", null, "悬浮歌词", -1)),
                          _createElementVNode("button", {
                            class: _normalizeClass(["mp-lyric-toggle", { on: lyricOverlayEnabled.value }]),
                            onClick: toggleLyricOverlay
                          }, _toDisplayString(lyricOverlayEnabled.value ? '已开启' : '已关闭'), 3)
                        ]))
                      : _createCommentVNode("", true),
                    _createElementVNode("div", { class: "mp-lyric-pop-foot" }, [
                      _createElementVNode("button", { onClick: saveLyricStyle }, "保存")
                    ])
                  ]))
                : _createCommentVNode("", true)
            ]),
            _createElementVNode("div", _hoisted_302, [
              _createElementVNode("button", {
                class: _normalizeClass(["mp-icon", { 'cast-on': castOutput.value === 'device', on: castPanelOpen.value }]),
                title: castOutput.value === 'device' ? `投送到 ${castLabel.value}` : '网页播放',
                onClick: toggleCastPanel
              }, [...(_cache[154] || (_cache[154] = [
                _createElementVNode("svg", {
                  class: "mp-svg",
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true"
                }, [
                  _createElementVNode("path", { d: "M1 18v3h3a3 3 0 0 0-3-3zm0-4v2a7 7 0 0 1 7 7h2a9 9 0 0 0-9-9zm0-4v2a11 11 0 0 1 11 11h2A13 13 0 0 0 1 10zm20-7H3a2 2 0 0 0-2 2v3h2V5h18v14h-7v2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" })
                ], -1)
              ]))], 10, _hoisted_303),
              (castPanelOpen.value)
                ? (_openBlock(), _createElementBlock("div", _hoisted_304, [
                    _createElementVNode("div", _hoisted_305, [
                      _cache[155] || (_cache[155] = _createElementVNode("b", null, "选择播放输出", -1)),
                      _createElementVNode("button", {
                        disabled: castScanning.value,
                        onClick: _withModifiers(refreshCastDevices, ["stop"])
                      }, _toDisplayString(castScanning.value ? '搜索中…' : '刷新 ↻'), 9, _hoisted_306)
                    ]),
                    _createElementVNode("button", {
                      class: _normalizeClass(["mp-cast-item", { on: castOutput.value === 'web' }]),
                      onClick: chooseWebOutput
                    }, [
                      _cache[156] || (_cache[156] = _createElementVNode("i", { class: "mp-cast-radio" }, null, -1)),
                      _cache[157] || (_cache[157] = _createElementVNode("span", null, "网页播放", -1)),
                      (castOutput.value === 'web')
                        ? (_openBlock(), _createElementBlock("em", _hoisted_307, "当前"))
                        : _createCommentVNode("", true)
                    ], 2),
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(castDevices.value, (item) => {
                      return (_openBlock(), _createElementBlock("button", {
                        key: item.udn || item.location,
                        class: _normalizeClass(["mp-cast-item", { on: castDevice.value?.udn === item.udn, offline: item.online === false }]),
                        onClick: $event => (chooseCastDevice(item))
                      }, [
                        _cache[158] || (_cache[158] = _createElementVNode("i", { class: "mp-cast-radio" }, null, -1)),
                        _createElementVNode("span", null, _toDisplayString(item.name), 1),
                        _createElementVNode("em", null, _toDisplayString(item.online === false ? '离线' : item.model), 1),
                        _createElementVNode("span", {
                          class: "mp-cast-info",
                          role: "button",
                          title: "设备支持的格式",
                          onClick: _withModifiers($event => (openCastInfo(item)), ["stop"])
                        }, "i", 8, _hoisted_309)
                      ], 10, _hoisted_308))
                    }), 128)),
                    (isDomainAccess.value)
                      ? (_openBlock(), _createElementBlock("div", _hoisted_310, " 当前通过域名访问；若设备能控制但播放不了，请在设置 → 高级填写局域网 API 地址（如 http://192.168.1.10:3001）。 "))
                      : _createCommentVNode("", true),
                    (!castDevices.value.length)
                      ? (_openBlock(), _createElementBlock("div", _hoisted_311, _toDisplayString(castScanning.value ? '正在搜索设备…' : '未发现 DLNA 设备，点刷新重试'), 1))
                      : _createCommentVNode("", true)
                  ]))
                : _createCommentVNode("", true)
            ]),
            _createElementVNode("div", _hoisted_312, [
              _createElementVNode("button", {
                class: _normalizeClass(["mp-icon mp-fx-btn", { on: fxMenuOpen.value }]),
                title: "视觉效果",
                onClick: _withModifiers(toggleFxMenu, ["stop"])
              }, [...(_cache[159] || (_cache[159] = [
                _createElementVNode("svg", {
                  class: "mp-svg",
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true"
                }, [
                  _createElementVNode("path", { d: "M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" })
                ], -1)
              ]))], 2),
              (fxMenuOpen.value)
                ? (_openBlock(), _createElementBlock("div", {
                    key: 0,
                    class: "mp-fx-menu",
                    onClick: _cache[44] || (_cache[44] = _withModifiers(() => {}, ["stop"]))
                  }, [
                    _createElementVNode("button", {
                      class: _normalizeClass({ on: effect.value === 'vinyl' }),
                      onClick: _cache[40] || (_cache[40] = $event => (selectEffect('vinyl')))
                    }, [...(_cache[160] || (_cache[160] = [
                      _createElementVNode("span", null, "●", -1),
                      _createTextVNode("黑胶", -1)
                    ]))], 2),
                    (!spectrumUnavailable.value)
                      ? (_openBlock(), _createElementBlock("button", {
                          key: 0,
                          class: _normalizeClass({ on: effect.value === 'bars' }),
                          onClick: _cache[41] || (_cache[41] = $event => (selectEffect('bars')))
                        }, [...(_cache[161] || (_cache[161] = [
                          _createElementVNode("span", null, "▥", -1),
                          _createTextVNode("频谱", -1)
                        ]))], 2))
                      : _createCommentVNode("", true),
                    (!spectrumUnavailable.value)
                      ? (_openBlock(), _createElementBlock("button", {
                          key: 1,
                          class: _normalizeClass({ on: effect.value === 'vu' }),
                          onClick: _cache[42] || (_cache[42] = $event => (selectEffect('vu')))
                        }, [...(_cache[162] || (_cache[162] = [
                          _createElementVNode("span", null, "◔", -1),
                          _createTextVNode("VU", -1)
                        ]))], 2))
                      : _createCommentVNode("", true),
                    _createElementVNode("button", {
                      class: _normalizeClass({ on: effect.value === 'art' }),
                      onClick: _cache[43] || (_cache[43] = $event => (selectEffect('art')))
                    }, [...(_cache[163] || (_cache[163] = [
                      _createElementVNode("span", null, "▣", -1),
                      _createTextVNode("简约", -1)
                    ]))], 2)
                  ]))
                : _createCommentVNode("", true),
              (stylePanelOpen.value && (effect.value === 'vu' || effect.value === 'bars'))
                ? (_openBlock(), _createElementBlock("div", {
                    key: 1,
                    class: "mp-style-pop",
                    onClick: _cache[51] || (_cache[51] = _withModifiers(() => {}, ["stop"]))
                  }, [
                    (effect.value === 'vu')
                      ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                          _createElementVNode("button", {
                            class: _normalizeClass({ on: vuStyle.value === 'bar' }),
                            onClick: _cache[45] || (_cache[45] = $event => (pickVuStyle('bar')))
                          }, "横条双表", 2),
                          _createElementVNode("button", {
                            class: _normalizeClass({ on: vuStyle.value === 'square' }),
                            onClick: _cache[46] || (_cache[46] = $event => (pickVuStyle('square')))
                          }, "方形双表", 2),
                          _createElementVNode("button", {
                            class: _normalizeClass({ on: vuStyle.value === 'round' }),
                            onClick: _cache[47] || (_cache[47] = $event => (pickVuStyle('round')))
                          }, "圆形双表", 2)
                        ], 64))
                      : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                          _createElementVNode("button", {
                            class: _normalizeClass({ on: spectrumMode.value === '1' }),
                            onClick: _cache[48] || (_cache[48] = $event => (pickSpectrum('1')))
                          }, "1 倍频程", 2),
                          _createElementVNode("button", {
                            class: _normalizeClass({ on: spectrumMode.value === '1/3' }),
                            onClick: _cache[49] || (_cache[49] = $event => (pickSpectrum('1/3')))
                          }, "1/3 倍频程", 2),
                          _createElementVNode("button", {
                            class: _normalizeClass({ on: spectrumMode.value === '1/6' }),
                            onClick: _cache[50] || (_cache[50] = $event => (pickSpectrum('1/6')))
                          }, "1/6 倍频程", 2)
                        ], 64))
                  ]))
                : _createCommentVNode("", true)
            ]),
            _createElementVNode("button", {
              class: _normalizeClass(["mp-icon", { liked: isLiked.value }]),
              title: "收藏",
              onClick: _withModifiers(toggleLike, ["stop"])
            }, [...(_cache[164] || (_cache[164] = [
              _createElementVNode("svg", {
                class: "mp-svg",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" })
              ], -1)
            ]))], 2)
          ]),
          _createElementVNode("div", _hoisted_313, [
            _createElementVNode("button", {
              class: "mp-icon",
              title: "上一首",
              onClick: prev$1
            }, [...(_cache[165] || (_cache[165] = [
              _createElementVNode("svg", {
                class: "mp-svg",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M6 5h2v14H6zM19 5.5v13L9 12z" })
              ], -1)
            ]))]),
            _createElementVNode("button", {
              class: "mp-play",
              title: activePlaying.value ? '暂停' : '播放',
              onClick: togglePlay
            }, [
              (activePlaying.value)
                ? (_openBlock(), _createElementBlock("svg", _hoisted_315, [...(_cache[166] || (_cache[166] = [
                    _createElementVNode("path", { d: "M7 5h4v14H7zM13 5h4v14h-4z" }, null, -1)
                  ]))]))
                : (_openBlock(), _createElementBlock("svg", _hoisted_316, [...(_cache[167] || (_cache[167] = [
                    _createElementVNode("path", { d: "M8 5.5v13L19 12z" }, null, -1)
                  ]))]))
            ], 8, _hoisted_314),
            _createElementVNode("button", {
              class: "mp-icon",
              title: "下一首",
              disabled: !_unref(canNext),
              onClick: next$1
            }, [...(_cache[168] || (_cache[168] = [
              _createElementVNode("svg", {
                class: "mp-svg",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M16 5h2v14h-2zM5 5.5v13L15 12z" })
              ], -1)
            ]))], 8, _hoisted_317)
          ]),
          _createElementVNode("div", _hoisted_318, [
            _createElementVNode("button", {
              class: "mp-icon mp-stop-btn",
              title: "停止并清空播放",
              onClick: _withModifiers(clearCurrent, ["stop"])
            }, [...(_cache[169] || (_cache[169] = [
              _createElementVNode("svg", {
                class: "mp-svg",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M6 6h12v12H6z" })
              ], -1)
            ]))]),
            _createElementVNode("button", {
              class: "mp-icon mp-mode-btn",
              title: playModeTitle.value,
              onClick: _withModifiers(cyclePlayMode, ["stop"])
            }, [
              (_openBlock(), _createElementBlock("svg", _hoisted_320, [
                _createElementVNode("path", { d: playModePath.value }, null, 8, _hoisted_321)
              ]))
            ], 8, _hoisted_319),
            _createElementVNode("div", {
              class: "mp-volume",
              onWheel: _withModifiers(onVolumeWheel, ["prevent"])
            }, [
              _createElementVNode("button", {
                class: _normalizeClass(["mp-icon", { muted: isMuted.value, on: volOpenNp.value }]),
                title: volumeTitle.value,
                onClick: _cache[52] || (_cache[52] = _withModifiers($event => (onVolumeButtonClick('np')), ["stop"]))
              }, [
                (_openBlock(), _createElementBlock("svg", _hoisted_323, [
                  (isMuted.value)
                    ? (_openBlock(), _createElementBlock("path", _hoisted_324))
                    : (_unref(volume) < 0.35)
                      ? (_openBlock(), _createElementBlock("path", _hoisted_325))
                      : (_openBlock(), _createElementBlock("path", _hoisted_326))
                ]))
              ], 10, _hoisted_322),
              _withDirectives(_createElementVNode("div", {
                class: "mp-vol-pop",
                onClick: _cache[56] || (_cache[56] = _withModifiers(() => {}, ["stop"]))
              }, [
                _createElementVNode("button", {
                  class: "mp-vol-mute",
                  title: isMuted.value ? '取消静音' : '静音',
                  onClick: _withModifiers(toggleMute, ["stop"])
                }, [
                  (_openBlock(), _createElementBlock("svg", _hoisted_328, [
                    (isMuted.value)
                      ? (_openBlock(), _createElementBlock("path", _hoisted_329))
                      : (_openBlock(), _createElementBlock("path", _hoisted_330))
                  ]))
                ], 8, _hoisted_327),
                _createElementVNode("span", _hoisted_331, _toDisplayString(Math.round(volumePct.value)) + "%", 1),
                _createElementVNode("button", {
                  class: "mp-vol-step",
                  onClick: _cache[53] || (_cache[53] = _withModifiers($event => (nudgeVolume(0.05)), ["stop"]))
                }, "+"),
                _createElementVNode("div", {
                  ref_key: "volTrackNp",
                  ref: volTrackNp,
                  class: "mp-vol-track",
                  onPointerdown: _cache[54] || (_cache[54] = $event => (startVolumeDrag($event, volTrackNp.value)))
                }, [
                  _createElementVNode("div", {
                    class: "mp-vol-fill",
                    style: _normalizeStyle({ height: volumePct.value + '%' })
                  }, null, 4)
                ], 544),
                _createElementVNode("button", {
                  class: "mp-vol-step",
                  onClick: _cache[55] || (_cache[55] = _withModifiers($event => (nudgeVolume(-0.05)), ["stop"]))
                }, "−")
              ], 512), [
                [_vShow, volOpenNp.value]
              ])
            ], 32),
            _createElementVNode("button", {
              class: _normalizeClass(["mp-icon", { on: queueOpen.value }]),
              title: "播放列表",
              onClick: _cache[57] || (_cache[57] = $event => (queueOpen.value = !queueOpen.value))
            }, [...(_cache[170] || (_cache[170] = [
              _createElementVNode("svg", {
                class: "mp-svg",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zm14-8v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5z" })
              ], -1)
            ]))], 2),
            _createElementVNode("button", {
              class: _normalizeClass(["mp-icon", { on: trackMenuOpen.value && trackMenuTrack.value?.id === _unref(current)?.id }]),
              title: "更多",
              onClick: _cache[58] || (_cache[58] = _withModifiers($event => (toggleTrackMenu(_unref(current), $event, 'player')), ["stop"]))
            }, [...(_cache[171] || (_cache[171] = [
              _createElementVNode("svg", {
                class: "mp-svg",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
              ], -1)
            ]))], 2)
          ])
        ])
      ])
    ], 2),
    (coverPickerOpen.value)
      ? (_openBlock(), _createElementBlock("div", _hoisted_332, [
          _createElementVNode("div", _hoisted_333, [
            _cache[174] || (_cache[174] = _createElementVNode("b", null, "匹配歌曲信息", -1)),
            _createElementVNode("label", _hoisted_334, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[59] || (_cache[59] = $event => ((writeBackEnabled).value = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, writeBackEnabled.value]
              ]),
              _cache[173] || (_cache[173] = _createTextVNode(" 匹配后写回歌曲文件 ", -1))
            ]),
            _createElementVNode("button", {
              class: "mp-icon",
              onClick: closeCoverPicker
            }, "✕")
          ]),
          _createElementVNode("div", _hoisted_335, [
            _withDirectives(_createElementVNode("select", {
              "onUpdate:modelValue": _cache[60] || (_cache[60] = $event => ((matchSource).value = $event)),
              class: "mp-match-source",
              onChange: searchCovers
            }, [...(_cache[175] || (_cache[175] = [
              _createElementVNode("option", { value: "all" }, "全部来源", -1),
              _createElementVNode("option", { value: "netease" }, "网易云", -1),
              _createElementVNode("option", { value: "qq" }, "QQ 音乐", -1),
              _createElementVNode("option", { value: "itunes" }, "iTunes", -1)
            ]))], 544), [
              [_vModelSelect, matchSource.value]
            ]),
            _withDirectives(_createElementVNode("input", {
              "onUpdate:modelValue": _cache[61] || (_cache[61] = $event => ((coverQuery).value = $event)),
              placeholder: "歌名 / 艺人",
              onKeyup: _withKeys(searchCovers, ["enter"])
            }, null, 544), [
              [_vModelText, coverQuery.value]
            ]),
            _createElementVNode("button", {
              class: "mp-primary",
              onClick: searchCovers
            }, "搜索")
          ]),
          _createElementVNode("div", _hoisted_336, [
            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(coverCandidates.value, (item) => {
              return (_openBlock(), _createElementBlock("div", {
                key: item.title + item.artist,
                class: "mp-match-item"
              }, [
                (item.cover_url)
                  ? (_openBlock(), _createElementBlock("img", {
                      key: 0,
                      class: "mp-match-cover",
                      src: item.cover_url,
                      alt: "",
                      loading: "lazy",
                      onError: hideImg
                    }, null, 40, _hoisted_337))
                  : (_openBlock(), _createElementBlock("div", _hoisted_338, "♪")),
                _createElementVNode("div", _hoisted_339, [
                  _createElementVNode("b", null, [
                    _createTextVNode(_toDisplayString(item.title), 1),
                    (item.title_zh)
                      ? (_openBlock(), _createElementBlock("span", _hoisted_340, " · " + _toDisplayString(item.title_zh), 1))
                      : _createCommentVNode("", true)
                  ]),
                  _createElementVNode("i", null, [
                    _createTextVNode(_toDisplayString(item.artist), 1),
                    (item.album)
                      ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                          _createTextVNode(" · " + _toDisplayString(item.album), 1)
                        ], 64))
                      : _createCommentVNode("", true)
                  ]),
                  _createElementVNode("span", _hoisted_341, _toDisplayString(matchSourceLabel(item.source)), 1)
                ]),
                _createElementVNode("div", _hoisted_342, [
                  _createElementVNode("button", {
                    class: "mp-match-preview",
                    onClick: $event => (previewLyrics(item))
                  }, "预览歌词", 8, _hoisted_343),
                  _createElementVNode("button", {
                    class: "mp-match-use",
                    onClick: $event => (applyCover(item))
                  }, "使用这个", 8, _hoisted_344)
                ])
              ]))
            }), 128))
          ]),
          (coverSearching.value)
            ? (_openBlock(), _createElementBlock("div", _hoisted_345, "搜索中…"))
            : (!coverCandidates.value.length)
              ? (_openBlock(), _createElementBlock("div", _hoisted_346, "没有候选，换个关键词试试"))
              : _createCommentVNode("", true),
          (previewOpen.value)
            ? (_openBlock(), _createElementBlock("div", _hoisted_347, [
                _createElementVNode("div", _hoisted_348, [
                  _createElementVNode("b", null, [
                    _createTextVNode(_toDisplayString(previewItem.value?.title), 1),
                    (previewItem.value?.title_zh)
                      ? (_openBlock(), _createElementBlock("span", _hoisted_349, " · " + _toDisplayString(previewItem.value.title_zh), 1))
                      : _createCommentVNode("", true)
                  ]),
                  _createElementVNode("span", _hoisted_350, _toDisplayString(lyricSourceLabel(previewData.value?.source)), 1),
                  _createElementVNode("span", {
                    class: _normalizeClass(["mp-preview-tag", { ok: previewData.value?.has_lyrics }])
                  }, _toDisplayString(previewData.value?.has_lyrics ? '有歌词' : '无歌词'), 3),
                  _createElementVNode("span", {
                    class: _normalizeClass(["mp-preview-tag", { ok: previewData.value?.has_translation }])
                  }, _toDisplayString(previewData.value?.has_translation ? '有翻译' : '无翻译'), 3),
                  _createElementVNode("button", {
                    class: "mp-preview-apply",
                    disabled: !previewItem.value,
                    onClick: _cache[62] || (_cache[62] = $event => (applyCover(previewItem.value)))
                  }, "应用", 8, _hoisted_351),
                  _createElementVNode("button", {
                    class: "mp-icon",
                    onClick: _cache[63] || (_cache[63] = $event => (previewOpen.value = false))
                  }, "✕")
                ]),
                _createElementVNode("div", _hoisted_352, [
                  (previewLoading.value)
                    ? (_openBlock(), _createElementBlock("div", _hoisted_353, "正在获取歌词…"))
                    : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                        (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(previewLines.value, (line, index) => {
                          return (_openBlock(), _createElementBlock("div", {
                            key: index,
                            class: "mp-preview-line"
                          }, [
                            _createElementVNode("span", null, _toDisplayString(line.text), 1),
                            (line.translation)
                              ? (_openBlock(), _createElementBlock("em", _hoisted_354, _toDisplayString(line.translation), 1))
                              : _createCommentVNode("", true)
                          ]))
                        }), 128)),
                        (!previewLines.value.length)
                          ? (_openBlock(), _createElementBlock("div", _hoisted_355, "这个候选没有可用歌词"))
                          : _createCommentVNode("", true)
                      ], 64))
                ])
              ]))
            : _createCommentVNode("", true)
        ]))
      : _createCommentVNode("", true),
    (qualityMenuOpen.value)
      ? (_openBlock(), _createElementBlock("div", {
          key: 2,
          class: "mp-quality-pop",
          style: _normalizeStyle(qualityMenuStyle.value),
          onClick: _cache[64] || (_cache[64] = _withModifiers(() => {}, ["stop"]))
        }, [
          _cache[176] || (_cache[176] = _createElementVNode("div", { class: "mp-quality-pop-head" }, "网易云音质", -1)),
          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(netease.value.quality_options, (opt) => {
            return (_openBlock(), _createElementBlock("button", {
              key: opt.value,
              class: _normalizeClass({ on: opt.value === netease.value.quality }),
              disabled: qualityBusy.value,
              onClick: $event => (chooseNeteaseQuality(opt.value))
            }, [
              _createElementVNode("span", null, _toDisplayString(opt.label), 1),
              (opt.value === netease.value.quality)
                ? (_openBlock(), _createElementBlock("i", _hoisted_357, "✓"))
                : _createCommentVNode("", true)
            ], 10, _hoisted_356))
          }), 128)),
          _cache[177] || (_cache[177] = _createElementVNode("p", null, "会员不足时自动降到可播放音质", -1))
        ], 4))
      : _createCommentVNode("", true),
    (playlistPickerOpen.value)
      ? (_openBlock(), _createElementBlock("div", _hoisted_358, [
          _createElementVNode("div", _hoisted_359, [
            _cache[178] || (_cache[178] = _createElementVNode("b", null, "添加到歌单", -1)),
            _createElementVNode("span", _hoisted_360, _toDisplayString(displayTitle(playlistPickerTrack.value)), 1),
            _createElementVNode("button", {
              class: "mp-icon",
              onClick: closePlaylistPicker
            }, "✕")
          ]),
          _createElementVNode("div", _hoisted_361, [
            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(neteasePlaylists.value, (item) => {
              return (_openBlock(), _createElementBlock("button", {
                key: item.id,
                disabled: playlistPickerBusy.value,
                onClick: $event => (addToNeteasePlaylist(item))
              }, [
                (item.cover_url)
                  ? (_openBlock(), _createElementBlock("img", {
                      key: 0,
                      src: item.cover_url,
                      alt: "",
                      loading: "lazy",
                      onError: hideImg
                    }, null, 40, _hoisted_363))
                  : _createCommentVNode("", true),
                _createElementVNode("span", _hoisted_364, _toDisplayString(item.name), 1),
                _createElementVNode("i", null, _toDisplayString(item.track_count) + " 首", 1)
              ], 8, _hoisted_362))
            }), 128)),
            (!neteasePlaylists.value.length)
              ? (_openBlock(), _createElementBlock("div", _hoisted_365, "暂无歌单"))
              : _createCommentVNode("", true)
          ])
        ]))
      : _createCommentVNode("", true),
    _createElementVNode("aside", {
      class: _normalizeClass(["mp-queue", { open: queueOpen.value }])
    }, [
      _cache[182] || (_cache[182] = _createElementVNode("div", { class: "mp-queue-hint" }, "拖动歌曲可排序，点 ✕ 移出列表", -1)),
      _createElementVNode("div", _hoisted_366, [
        (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_unref(queue), (track, index) => {
          return (_openBlock(), _createElementBlock("div", {
            key: `${track.id}-${index}`,
            class: _normalizeClass(["mp-track mp-queue-row", {
            active: index === _unref(currentIndex),
            dragging: queueDragIndex.value === index,
            'drag-over': queueDragOver.value === index,
          }]),
            role: "button",
            tabindex: "0",
            draggable: "true",
            onClick: $event => (selectQueue(index)),
            onKeydown: _withKeys($event => (selectQueue(index)), ["enter"]),
            onDragstart: $event => (onQueueDragStart(index, $event)),
            onDragover: _withModifiers($event => (onQueueDragOver(index)), ["prevent"]),
            onDragleave: _cache[65] || (_cache[65] = $event => (queueDragOver.value = -1)),
            onDrop: _withModifiers($event => (onQueueDrop(index)), ["prevent"]),
            onDragend: onQueueDragEnd
          }, [
            _createElementVNode("span", _hoisted_368, _toDisplayString(index + 1), 1),
            _createElementVNode("span", _hoisted_369, [
              (track.cover_url)
                ? (_openBlock(), _createElementBlock("img", {
                    key: 0,
                    src: coverSrc(track),
                    alt: "",
                    loading: "lazy",
                    onError: hideImg
                  }, null, 40, _hoisted_370))
                : (_openBlock(), _createElementBlock("span", _hoisted_371, "♪"))
            ]),
            _createElementVNode("span", _hoisted_372, [
              _createElementVNode("b", null, _toDisplayString(track.title), 1),
              _createElementVNode("i", null, _toDisplayString(track.artist), 1)
            ]),
            _createElementVNode("span", _hoisted_373, _toDisplayString(fmt(track.duration)), 1),
            _createElementVNode("span", {
              class: "mp-track-add",
              role: "button",
              title: "更多",
              onClick: _withModifiers($event => (toggleTrackMenu(track, $event)), ["stop"])
            }, [...(_cache[179] || (_cache[179] = [
              _createElementVNode("svg", {
                class: "mp-svg",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" })
              ], -1)
            ]))], 8, _hoisted_374),
            _createElementVNode("span", _hoisted_375, [
              _createElementVNode("span", {
                role: "button",
                title: "上移",
                class: _normalizeClass({ disabled: index === 0 }),
                onClick: _withModifiers($event => (moveQueueBy(index, -1)), ["stop"])
              }, "▲", 10, _hoisted_376),
              _createElementVNode("span", {
                role: "button",
                title: "下移",
                class: _normalizeClass({ disabled: index === _unref(queue).length - 1 }),
                onClick: _withModifiers($event => (moveQueueBy(index, 1)), ["stop"])
              }, "▼", 10, _hoisted_377)
            ]),
            _createElementVNode("span", {
              class: "mp-queue-del",
              role: "button",
              title: "移出队列",
              onClick: _withModifiers($event => (removeQueueItem(index)), ["stop"])
            }, [...(_cache[180] || (_cache[180] = [
              _createElementVNode("svg", {
                class: "mp-svg",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z" })
              ], -1)
            ]))], 8, _hoisted_378)
          ], 42, _hoisted_367))
        }), 128)),
        _createElementVNode("button", {
          class: "mp-track mp-track-insert",
          onClick: openInsert
        }, [...(_cache[181] || (_cache[181] = [
          _createElementVNode("span", { class: "mp-track-no" }, "＋", -1),
          _createElementVNode("span", { class: "mp-track-insert-text" }, "添加到播放列表", -1)
        ]))]),
        (!_unref(queue).length)
          ? (_openBlock(), _createElementBlock("div", _hoisted_379, "队列为空"))
          : _createCommentVNode("", true)
      ]),
      _createElementVNode("button", {
        class: "mp-queue-collapse",
        onClick: _cache[66] || (_cache[66] = $event => (queueOpen.value = false))
      }, "收起队列")
    ], 2),
    (castInfoOpen.value)
      ? (_openBlock(), _createElementBlock("div", {
          key: 4,
          class: "mp-detail-modal",
          onClick: _withModifiers(closeCastInfo, ["self"])
        }, [
          _createElementVNode("div", _hoisted_380, [
            _createElementVNode("div", _hoisted_381, [
              _createElementVNode("b", null, _toDisplayString(castInfoDevice.value?.name || '设备支持的格式'), 1),
              _createElementVNode("button", {
                class: "mp-icon",
                onClick: closeCastInfo
              }, "✕")
            ]),
            _createElementVNode("div", _hoisted_382, [
              (castInfoLoading.value)
                ? (_openBlock(), _createElementBlock("div", _hoisted_383, "读取中…"))
                : (castInfoError.value)
                  ? (_openBlock(), _createElementBlock("div", _hoisted_384, _toDisplayString(castInfoError.value), 1))
                  : (castInfo.value)
                    ? (_openBlock(), _createElementBlock(_Fragment, { key: 2 }, [
                        (castInfoDevice.value?.model || castInfoDevice.value?.manufacturer)
                          ? (_openBlock(), _createElementBlock("p", _hoisted_385, _toDisplayString([castInfoDevice.value?.manufacturer, castInfoDevice.value?.model].filter(Boolean).join(' · ')), 1))
                          : _createCommentVNode("", true),
                        _createElementVNode("div", _hoisted_386, [
                          _cache[183] || (_cache[183] = _createElementVNode("b", null, "支持的音频格式", -1)),
                          (castInfo.value.formats?.length)
                            ? (_openBlock(), _createElementBlock("div", _hoisted_387, [
                                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(castInfo.value.formats, (fmt) => {
                                  return (_openBlock(), _createElementBlock("span", {
                                    key: fmt.mime
                                  }, _toDisplayString(fmt.label), 1))
                                }), 128))
                              ]))
                            : (_openBlock(), _createElementBlock("p", _hoisted_388, "设备未上报具体格式，按通配处理。")),
                          (castInfo.value.wildcard)
                            ? (_openBlock(), _createElementBlock("p", _hoisted_389, " 设备还声明了通配格式；APE、DSD、WMA 仍会按转码处理。 "))
                            : _createCommentVNode("", true)
                        ]),
                        _createElementVNode("div", _hoisted_390, [
                          _cache[184] || (_cache[184] = _createElementVNode("b", null, "当前歌曲", -1)),
                          (castInfo.value.decision)
                            ? (_openBlock(), _createElementBlock("p", _hoisted_391, _toDisplayString(castInfo.value.decision.label), 1))
                            : (_openBlock(), _createElementBlock("p", _hoisted_392, "当前没有播放中的歌曲。"))
                        ])
                      ], 64))
                    : _createCommentVNode("", true)
            ])
          ])
        ]))
      : _createCommentVNode("", true),
    (trackMenuOpen.value)
      ? (_openBlock(), _createElementBlock("div", {
          key: 5,
          ref_key: "trackMenuRef",
          ref: trackMenuRef,
          class: _normalizeClass(["mp-track-menu", { ready: trackMenuReady.value }]),
          style: _normalizeStyle(trackMenuStyle.value),
          onClick: _cache[67] || (_cache[67] = _withModifiers(() => {}, ["stop"]))
        }, [
          (trackMenuOrigin.value === 'list' && (!_unref(current) || trackMenuTrack.value?.id !== _unref(current)?.id))
            ? (_openBlock(), _createElementBlock("button", {
                key: 0,
                onClick: addToNext
              }, "⏭ 下一首播放"))
            : _createCommentVNode("", true),
          (trackMenuOrigin.value === 'list')
            ? (_openBlock(), _createElementBlock("button", {
                key: 1,
                onClick: appendMenuTrack
              }, "＋ 添加到播放列表末尾"))
            : _createCommentVNode("", true),
          _createElementVNode("button", { onClick: openPlaylistPickerFromMenu }, "＋ 添加到歌单"),
          (!isNeteaseTrack(trackMenuTrack.value))
            ? (_openBlock(), _createElementBlock("button", {
                key: 2,
                onClick: openMatchFromMenu
              }, "✎ 匹配歌曲信息与歌词"))
            : _createCommentVNode("", true),
          _createElementVNode("button", { onClick: openTrackDetail }, "ⓘ 歌曲详情与参数"),
          (trackMenuOrigin.value === 'player' && !hostNative.value && castOutput.value !== 'device')
            ? (_openBlock(), _createElementBlock("button", {
                key: 3,
                onClick: openEqualizer
              }, "♫ 调音（均衡器）"))
            : _createCommentVNode("", true)
        ], 6))
      : _createCommentVNode("", true),
    (trackDetailOpen.value)
      ? (_openBlock(), _createElementBlock("div", {
          key: 6,
          class: "mp-detail-modal",
          onClick: _cache[69] || (_cache[69] = _withModifiers($event => (trackDetailOpen.value = false), ["self"]))
        }, [
          _createElementVNode("div", _hoisted_393, [
            _createElementVNode("div", _hoisted_394, [
              _cache[185] || (_cache[185] = _createElementVNode("b", null, "歌曲详情", -1)),
              _createElementVNode("button", {
                class: "mp-icon",
                onClick: _cache[68] || (_cache[68] = $event => (trackDetailOpen.value = false))
              }, "✕")
            ]),
            _createElementVNode("div", _hoisted_395, [
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(trackDetailItems.value, (item) => {
                return (_openBlock(), _createElementBlock("div", {
                  key: item[0],
                  class: "mp-detail-row"
                }, [
                  _createElementVNode("span", null, _toDisplayString(item[0]), 1),
                  _createElementVNode("b", null, _toDisplayString(item[1]), 1)
                ]))
              }), 128))
            ])
          ])
        ]))
      : _createCommentVNode("", true),
    (eqOpen.value)
      ? (_openBlock(), _createElementBlock("div", {
          key: 7,
          class: "mp-detail-modal",
          onClick: _cache[72] || (_cache[72] = _withModifiers($event => (eqOpen.value = false), ["self"]))
        }, [
          _createElementVNode("div", _hoisted_396, [
            _createElementVNode("div", _hoisted_397, [
              _cache[187] || (_cache[187] = _createElementVNode("b", null, "调音（均衡器）", -1)),
              _createElementVNode("button", {
                class: "mp-icon",
                onClick: _cache[70] || (_cache[70] = $event => (eqOpen.value = false))
              }, [...(_cache[186] || (_cache[186] = [
                _createElementVNode("svg", {
                  class: "mp-svg",
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true"
                }, [
                  _createElementVNode("path", { d: "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z" })
                ], -1)
              ]))])
            ]),
            _cache[188] || (_cache[188] = _createElementVNode("p", { class: "mp-eq-tip" }, "仅对网页播放生效；投送到设备时音频在设备上解码，调音不起作用。", -1)),
            _createElementVNode("div", _hoisted_398, [
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(eqPresets.value, (preset) => {
                return (_openBlock(), _createElementBlock("button", {
                  key: preset.id,
                  class: _normalizeClass(["mp-eq-chip", { on: preset.id === eqActiveId.value }]),
                  onClick: $event => (selectEqPreset(preset))
                }, _toDisplayString(preset.name), 11, _hoisted_399))
              }), 128)),
              (!eqPresets.value.length)
                ? (_openBlock(), _createElementBlock("span", _hoisted_400, "还没有预设，调好后点「保存」"))
                : _createCommentVNode("", true)
            ]),
            _createElementVNode("div", _hoisted_401, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[71] || (_cache[71] = $event => ((eqName).value = $event)),
                class: "mp-eq-name",
                type: "text",
                maxlength: "40",
                placeholder: "预设名称"
              }, null, 512), [
                [_vModelText, eqName.value]
              ]),
              _createElementVNode("div", _hoisted_402, [
                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_unref(BAND_COUNTS), (count) => {
                  return (_openBlock(), _createElementBlock("button", {
                    key: count,
                    class: _normalizeClass(["mp-eq-count", { on: eqBands.value === count }]),
                    onClick: $event => (setEqBandCount(count))
                  }, _toDisplayString(count) + " 段", 11, _hoisted_403))
                }), 128))
              ])
            ]),
            _createElementVNode("div", _hoisted_404, [
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(eqBandLayout.value, (band, index) => {
                return (_openBlock(), _createElementBlock("div", {
                  key: index,
                  class: "mp-eq-band"
                }, [
                  _createElementVNode("span", _hoisted_405, _toDisplayString(eqGains.value[index] > 0 ? '+' : '') + _toDisplayString((eqGains.value[index] || 0).toFixed(1)), 1),
                  _createElementVNode("div", _hoisted_406, [
                    _createElementVNode("input", {
                      type: "range",
                      min: "-12",
                      max: "12",
                      step: "0.5",
                      value: eqGains.value[index] || 0,
                      onInput: $event => (onEqGain(index, $event.target.value))
                    }, null, 40, _hoisted_407)
                  ]),
                  _createElementVNode("span", _hoisted_408, _toDisplayString(band.label), 1)
                ]))
              }), 128))
            ]),
            _createElementVNode("div", _hoisted_409, [
              _createElementVNode("button", {
                class: _normalizeClass(["mp-eq-btn", { on: eqAuto.value }]),
                onClick: toggleEqAuto
              }, _toDisplayString(eqAuto.value ? '自动防削波：开' : '自动防削波：关'), 3),
              (eqAuto.value && eqAutoCompensation.value < 0)
                ? (_openBlock(), _createElementBlock("span", _hoisted_410, " 最大提升 +" + _toDisplayString(Math.abs(eqAutoCompensation.value).toFixed(1)) + "dB，已自动回退 " + _toDisplayString(Math.abs(eqAutoCompensation.value).toFixed(1)) + "dB 防止破音 ", 1))
                : (eqAuto.value)
                  ? (_openBlock(), _createElementBlock("span", _hoisted_411, "只在有频段提升时自动回退音量，避免破音"))
                  : _createCommentVNode("", true)
            ]),
            _createElementVNode("div", _hoisted_412, [
              _createElementVNode("button", {
                class: _normalizeClass(["mp-eq-btn", { on: eqEnabled.value }]),
                onClick: toggleEqEnabled
              }, _toDisplayString(eqEnabled.value ? '调音已开启' : '调音已关闭'), 3),
              _createElementVNode("button", {
                class: "mp-eq-btn",
                onClick: resetEqGains
              }, "重置平直"),
              _createElementVNode("button", {
                class: "mp-eq-btn",
                disabled: eqBusy.value,
                onClick: saveEqAsNew
              }, "另存为", 8, _hoisted_413),
              _createElementVNode("button", {
                class: "mp-eq-btn",
                disabled: eqBusy.value,
                onClick: deleteEqPreset
              }, "删除预设", 8, _hoisted_414),
              _createElementVNode("button", {
                class: "mp-eq-btn primary",
                disabled: eqBusy.value,
                onClick: saveEqPreset
              }, "保存", 8, _hoisted_415)
            ])
          ])
        ]))
      : _createCommentVNode("", true),
    (insertOpen.value)
      ? (_openBlock(), _createElementBlock("div", {
          key: 8,
          class: "mp-detail-modal",
          onClick: _cache[75] || (_cache[75] = _withModifiers($event => (insertOpen.value = false), ["self"]))
        }, [
          _createElementVNode("div", _hoisted_416, [
            _createElementVNode("div", _hoisted_417, [
              _cache[190] || (_cache[190] = _createElementVNode("b", null, "添加到播放列表", -1)),
              _createElementVNode("button", {
                class: "mp-icon",
                onClick: _cache[73] || (_cache[73] = $event => (insertOpen.value = false))
              }, [...(_cache[189] || (_cache[189] = [
                _createElementVNode("svg", {
                  class: "mp-svg",
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true"
                }, [
                  _createElementVNode("path", { d: "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z" })
                ], -1)
              ]))])
            ]),
            _createElementVNode("div", _hoisted_418, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[74] || (_cache[74] = $event => ((insertQuery).value = $event)),
                placeholder: "搜索歌名 / 艺人 / 专辑",
                onKeyup: _withKeys(searchInsert, ["enter"])
              }, null, 544), [
                [_vModelText, insertQuery.value]
              ]),
              _createElementVNode("button", {
                class: "mp-primary",
                onClick: searchInsert
              }, "搜索")
            ]),
            _createElementVNode("div", _hoisted_419, [
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(insertResults.value, (track) => {
                return (_openBlock(), _createElementBlock("button", {
                  key: track.id,
                  class: "mp-track",
                  onClick: $event => (insertTrack(track))
                }, [
                  _createElementVNode("span", _hoisted_421, [
                    (track.cover_url)
                      ? (_openBlock(), _createElementBlock("img", {
                          key: 0,
                          src: coverSrc(track),
                          alt: "",
                          loading: "lazy",
                          onError: hideImg
                        }, null, 40, _hoisted_422))
                      : (_openBlock(), _createElementBlock("span", _hoisted_423, "♪"))
                  ]),
                  _createElementVNode("span", _hoisted_424, [
                    _createElementVNode("b", null, _toDisplayString(track.title), 1),
                    _createElementVNode("i", null, _toDisplayString(track.artist) + " · " + _toDisplayString(track.album), 1)
                  ]),
                  _cache[191] || (_cache[191] = _createElementVNode("span", { class: "mp-insert-add" }, "添加", -1))
                ], 8, _hoisted_420))
              }), 128)),
              (insertLoading.value)
                ? (_openBlock(), _createElementBlock("div", _hoisted_425, "搜索中…"))
                : (insertQuery.value && !insertResults.value.length)
                  ? (_openBlock(), _createElementBlock("div", _hoisted_426, "没有找到歌曲"))
                  : (!insertQuery.value)
                    ? (_openBlock(), _createElementBlock("div", _hoisted_427, "输入关键词搜索，点击结果添加到队列末尾"))
                    : _createCommentVNode("", true)
            ])
          ])
        ]))
      : _createCommentVNode("", true),
    _createElementVNode("div", {
      class: _normalizeClass(["mp-toast", { show: !!toastText.value }])
    }, _toDisplayString(toastText.value), 3)
  ], 2))
}
}

};
const MusicLibrary = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-8cc6e05d"]]);

export { MusicLibrary as M };
