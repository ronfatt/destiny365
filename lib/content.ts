export const signs = "鼠牛虎兔龙蛇马羊猴鸡狗猪",
  branches = "子丑寅卯辰巳午未申酉戌亥";
export const names =
  "智谋者 坚守者 破局者 疗愈者 领航者 洞察者 开拓者 觉醒者 创造者 执序者 守护者 聚福者".split(
    " ",
  );
export const en =
  "Strategist Builder Challenger Healer Sovereign Oracle Pioneer Awakened Innovator Perfectionist Guardian Harmonizer".split(
    " ",
  );
export const animals =
  "Rat Ox Tiger Rabbit Dragon Snake Horse Goat Monkey Rooster Dog Pig".split(
    " ",
  );
export const yearData = {
  editorialHexagram: 19,
  tarotIds: [11, 2],
  year: 2027,
  title: "丁未羊年",
  version: "丁未 v1.0",
  description: "阴火 · 阴土｜藏干 己、丁、乙｜天河水",
  stars: "太阴化禄 · 天同化权 · 天机化科 · 巨门化忌",
  symbol: "地泽临（编辑选定） · 2 + 0 + 2 + 7 = 11 / 2 · XI 正义与 II 女祭司",
  themes:
    "藏锋守智，谨慎识人 破旧立新，主动求变 以柔克刚，才华开路 贵在连接，顺势成长 建立秩序，厚积薄发 深耕专业，谋定后动 强强联手，合作破局 重新定位，自我蜕变 智慧变现，科技破局 专业立身，品质取胜 断舍离，重建人生秩序 资源整合，福在平衡".split(
      " ",
    ),
  months:
    "盘点资源 确定方向 小步尝试 寻找伙伴 建立边界 调整节奏 回看初心 分享成果 重订约定 精简计划 整理经验 留给未来".split(
      " ",
    ),
  chapters:
    "命运之门 天命觉醒 选择的代价 贵人的出现 欲望与试炼 破局之战 内在的力量 盛极而转 命运的契约 取舍之间 智慧的归来 新世界的序章".split(
      " ",
    ),
};
export const gifts =
  "观察细节 稳定根基 勇于尝试 倾听感受 协调全局 深入研究 探索未知 表达创意 改良工具 打磨品质 守护承诺 分享资源".split(
    " ",
  );
export const actions =
  "列出做决定前还缺的两条信息 给一个长期计划留出十五分钟 试做一直不敢开始的第一步 给一位挂念的人发条消息 把团队的共同目标写成一句话 静心读完一篇专业文章 换一条散步路线观察沿途 写下三个不设限的想法 简化一个重复操作的步骤 检查一次容易遗漏的细节 确认近期能兑现的一项承诺 分享一个让生活更方便的小窍门".split(
    " ",
  );
export const themes =
  "谋定而后动 稳住自己的节奏 让勇气先行 听见心底的声音 看清全局，再出发 静以致远 走一条新的路 让创意落地 从改变中发现可能 专注真正重要的事 用行动回应信任 在分享中找到平衡".split(
    " ",
  );
export const areas = "事业 财富 感情 人际 身心".split(" ");
export const advice = [
  "选择一件能体现优势的小项目",
  "整理近期支出，分清需要和想要",
  "谈谈彼此期待，先听完再回应",
  "把模糊的承诺换成明确的约定",
  "为每天留一段没有屏幕的休息时间",
];
export const levels =
  "天命初启 星光觉醒 五行学徒 命理探索者 天机观察者 智慧行者 星轨领航者 天命守护者 万象洞察者 命运创造者".split(
    " ",
  );
export const limits = [0, 50, 150, 300, 500, 800, 1200, 1700, 2300, 3000];
export const xp = {
  签到: 5,
  阅读: 10,
  行动: 20,
  反思: 15,
  周读: 20,
  月目标: 50,
};
export function relation(a: number, b: number) {
  let pair = [branches[a], branches[b]].join(""),
    r: string[] = [];
  for (const [k, groups] of Object.entries({
    六合: "子丑 寅亥 卯戌 辰酉 巳申 午未",
    相冲: "子午 丑未 寅申 卯酉 辰戌 巳亥",
    相害: "子未 丑午 寅巳 卯辰 申亥 酉戌",
    相破: "子酉 丑辰 寅亥 卯午 巳申 未戌",
    刑组: "子卯 丑戌未 寅巳申",
    三合组: "申子辰 亥卯未 寅午戌 巳酉丑",
    三会组: "亥子丑 寅卯辰 巳午未 申酉戌",
  })) {
    if (
      a !== b &&
      groups.split(" ").some((g) => g.includes(pair[0]) && g.includes(pair[1]))
    )
      r.push(k);
  }
  return pair + " · " + (a === b ? "同支" : r.join("、") || "无直接组合");
}
export const spreads = [
  "每日一张",
  "过去 · 现在 · 未来",
  "事业思考",
  "感情关系",
  "自我成长",
  "抉择反思",
];
const majors =
  "愚人 魔术师 女祭司 皇后 皇帝 教皇 恋人 战车 力量 隐者 命运之轮 正义 倒吊人 死神 节制 恶魔 高塔 星星 月亮 太阳 审判 世界".split(
    " ",
  );
const keys =
  "启程 创造 直觉 滋养 秩序 传承 选择 方向 勇气 独处 周期 公平 换位 转变 调和 执念 重构 希望 迷雾 活力 觉察 整合".split(
    " ",
  );
export const cards = Array.from({ length: 78 }, (_, id) => {
  const i = (id - 22) % 14,
    s = Math.floor((id - 22) / 14),
    suit = ["权杖", "圣杯", "宝剑", "星币"][s];
  const name =
    majors[id] ||
    suit + "一 二 三 四 五 六 七 八 九 十 侍从 骑士 皇后 国王".split(" ")[i];
  const key =
    keys[id] ||
    ["行动", "情感", "思维", "资源"][s] +
      "中的" +
      "契机 权衡 协作 稳定 摩擦 调整 尝试 积累 坚持 收尾 好奇 推进 包容 掌控".split(
        " ",
      )[i];
  return {
    id,
    name,
    key,
    suit: suit || "大阿卡纳",
    number: id < 22 ? id : i + 1,
    upright: "留意" + key + "带来的机会",
    reversed: "检视对" + key + "的忽略或过度依赖",
  };
});
export type Draw = { id: number; rev: boolean }[];
export const hex =
  "乾 坤 屯 蒙 需 讼 师 比 小畜 履 泰 否 同人 大有 谦 豫 随 蛊 临 观 噬嗑 贲 剥 复 无妄 大畜 颐 大过 坎 离 咸 恒 遁 大壮 晋 明夷 家人 睽 蹇 解 损 益 夬 姤 萃 升 困 井 革 鼎 震 艮 渐 归妹 丰 旅 巽 兑 涣 节 中孚 小过 既济 未济".split(
    " ",
  );
const table = [
  [2, 24, 7, 19, 15, 36, 46, 11],
  [16, 51, 40, 54, 62, 55, 32, 34],
  [8, 3, 29, 60, 39, 63, 48, 5],
  [45, 17, 47, 58, 31, 49, 28, 43],
  [23, 27, 4, 41, 52, 22, 18, 26],
  [35, 21, 64, 38, 56, 30, 50, 14],
  [20, 42, 59, 61, 53, 37, 57, 9],
  [12, 25, 6, 10, 33, 13, 44, 1],
];
export function gua(lines: number[], change = false) {
  let n = lines.reduce(
    (v, x, i) =>
      v + ((x % 2) ^ Number(change && (x === 6 || x === 9))) * 2 ** i,
    0,
  );
  return table[n >> 3][n % 8] - 1;
}
export const figures = hex.map((name, i) => {
  let n = table.flat().indexOf(i + 1),
    t = "地雷水泽山火风天";
  return {
    name,
    upper: t[n >> 3],
    lower: t[n % 8],
    lines: Array.from({ length: 6 }, (_, j) => (n >> j) & 1),
  };
});
export const guaAdvice =
  "主动开创，也给自己留出休整的时间|以承接和配合来支持共同目标|起步不易，先把资源与分工列清楚|放下成见，向有经验的人请教|等待条件成熟，先完成准备工作|分歧出现时，先核对双方的事实|协调行动前，明确谁承担责任|寻找愿意互相支持的同行者|积累小成果，别急着扩大规模|面对陌生规则时先观察再行动|打开沟通渠道，让信息双向流动|遇到阻塞，先保护自己的基本节奏|从共同兴趣出发建立合作|资源充足时，想一想如何分享|给别人发言的空间，也承认自己的不足|享受顺利的时刻，也做好下一步准备|顺应变化，但保留自己的判断|找出积累已久的小问题，从根源修正|走近一线，听取真正使用者的经验|换一个位置，重新观察熟悉的事|处理明确的障碍，界定可接受的边界|整理外在表达，让内容更易理解|减少消耗，先稳住基础|从中断处重新开始，给习惯一次机会|保持真诚，区分事实与猜想|把知识存下来，再用实践检验|关注每天接收的信息和说出的话|检查负荷，及时寻求分担|遇到重复困难，把可控步骤拆小|寻找能支撑你的价值和伙伴|感受彼此的回应，尊重对方的节奏|选择一个值得长期保持的小习惯|退出无效争论，留出思考空间|有力量时更需要克制和边界|让阶段性进展被合适的人看见|环境不明朗时，保留重要的想法|把家庭责任说清楚，再一起分担|允许差异存在，先从小事达成共识|道路受阻时，试试绕行或求助|解开一个误会，放下不必要的负担|主动精简，把时间还给重要的事|分享有用的资源，让合作双向受益|表达清晰立场，同时听取不同声音|新机会突然出现时，先检查条件|把分散的力量聚到一个共同目标|循序渐进，为下一步创造基础|资源有限时，保护最重要的承诺|维护可持续共享的资源|改变旧习惯之前，先解释改变的原因|把现有经验转化为新的工作方式|意外变化后，先恢复日常秩序|适时停步，给情绪一点缓冲|按阶段推进，允许成长需要时间|厘清关系中的位置和承诺|繁忙时期也要留出检视时间|身处新环境，先了解当地习惯|用持续而温和的方式推动改变|通过真诚交流分享喜悦|让积压的想法找到表达的出口|设定合适的限度，给计划留有余地|说到做到，从小承诺建立信任|留心细节，控制这次尝试的规模|完成之后，再检查一次关键环节|接近终点仍需耐心，确认下一步条件".split(
    "|",
  );
const majorEn =
  "The Fool|The Magician|The High Priestess|The Empress|The Emperor|The Hierophant|The Lovers|The Chariot|Strength|The Hermit|Wheel of Fortune|Justice|The Hanged Man|Death|Temperance|The Devil|The Tower|The Star|The Moon|The Sun|Judgement|The World".split(
    "|",
  );
export const tarotName = (id: number) =>
  majorEn[id] ||
  "Ace Two Three Four Five Six Seven Eight Nine Ten Page Knight Queen King".split(
    " ",
  )[(id - 22) % 14] +
    " of " +
    ["Wands", "Cups", "Swords", "Pentacles"][Math.floor((id - 22) / 14)];
export const dailyPrompts = [
  "今天可以先了解谁的观点？",
  "什么事值得放慢脚步完成？",
  "你愿意把哪个想法变成一次尝试？",
  "哪段对话需要多一点耐心？",
  "你希望怎样分配自己的精力？",
  "哪条经验经得起再次验证？",
  "今天在哪里看见了新的可能？",
  "怎样让你的表达更贴近真实想法？",
  "能否借助工具省下一点时间？",
  "有哪个细节常被你忽略？",
  "你想怎样兑现对自己的承诺？",
  "哪项资源可以和别人分享？",
];
