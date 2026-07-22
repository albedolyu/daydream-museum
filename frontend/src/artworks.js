// 常设馆藏：历代的出神（公有领域真迹，CC0/PD）
// caption 是策展人手迹（文楷声部）——把每件作品读作一次走神

export const HERO_ART = {
  src: '/art/spilliaert-boardwalk.jpg',
  title: '夜之堤道',
  latin: 'Boardwalk at Night',
  artist: '莱昂·斯皮利亚特',
  year: '1908',
  medium: '纸本水墨与彩铅',
  caption: '斯皮利亚特失眠，就整夜沿着奥斯坦德的海堤走。',
}

// 首页常设展三件
export const PERMANENT = [
  {
    src: '/art/ma-yuan-moonlight.jpg',
    title: '月下把杯',
    latin: 'Drinking in the Moonlight',
    artist: '马远（传）',
    year: '南宋',
    medium: '绢本设色',
    caption: '把杯，望月。宋人管这叫神游——身体留在原地，别的都走了。',
    ratio: '1280 / 1279',
  },
  {
    src: '/art/vallotton-la-paresse.jpg',
    title: '慵懒',
    latin: 'La Paresse',
    artist: '费利克斯·瓦洛东',
    year: '1896',
    medium: '木刻',
    caption: '瓦洛东刻了几千刀，只为了让她什么都不必做。',
    ratio: '1280 / 1040',
  },
  {
    src: '/art/redon-eye-balloon.jpg',
    title: '眼睛，像一只奇怪的气球',
    latin: "L'Œil, comme un ballon bizarre",
    artist: '奥迪隆·雷东',
    year: '1882',
    medium: '石版',
    caption: '雷东说，眼睛是一只气球。它要去哪里，从不提前告诉大脑。',
    ratio: '1280 / 1690',
  },
  // ── 二期扩挂：列对位（col1 双绢本 / col2 双深色 / col3 双竖幅），勿重排 ──
  {
    src: '/art/lu-zhi-dream-butterfly.jpg',
    title: '梦蝶',
    latin: 'Zhuangzi Dreaming of a Butterfly',
    artist: '陆治（传）',
    year: '明',
    medium: '绢本水墨',
    caption: '睡着的是庄周。两只蝴蝶里，有一只拿不准自己是谁。',
    ratio: '1280 / 1298',
  },
  {
    src: '/art/friedrich-two-men-moon.jpg',
    title: '望月的两个人',
    latin: 'Two Men Contemplating the Moon',
    artist: '卡斯帕·大卫·弗里德里希',
    year: '约1825–30',
    medium: '布面油画',
    caption: '散步走到一半，月亮出来了。剩下那半截路，谁都没再提。',
    ratio: '1280 / 1025',
  },
  {
    src: '/art/corot-interrupted-reading.jpg',
    title: '被打断的阅读',
    latin: 'Interrupted Reading',
    artist: '卡米耶·柯罗',
    year: '约1870',
    medium: '布面油画（裱板）',
    caption: '手还替她夹着书页，人已经不在这一页了。',
    ratio: '1280 / 1818',
  },
]

// 出神室墙上那幅小画
export const ROOM_ART = {
  src: '/art/redon-closed-eyes.jpg',
  title: '闭眼',
  latin: 'Les Yeux clos',
  artist: '奥迪隆·雷东',
  year: '1890',
  medium: '石版',
  caption: '闭上眼睛的人，正在别处。',
}

// 页脚的蛾：关灯前最后一只，扑向灯的思绪
export const MOTH_ART = {
  src: '/art/hollar-moth.jpg',
  alt: '霍拉尔蚀刻的蛾，1646',
}

// 特展「夜曲」定音：全厅唯一的蓝，与门厅斯皮利亚特遥相呼应
export const NOCTURNE_ANCHOR = {
  src: '/art/jansson-evening-mood.jpg',
  title: '利丁厄的暮色',
  latin: 'Evening Mood-Lidingö',
  artist: '欧仁·扬松',
  year: '1900',
  medium: '布面油画',
  caption: '黄昏已尽，夜还没来。岔路口先亮起一颗星。',
  ratio: '1280 / 679',
}

// 特展「夜曲」并挂两幅：入夜第一、第二刻度（数组序即挂序）
export const NOCTURNES = [
  {
    src: '/art/whistler-nocturne-salute.jpg',
    title: '夜曲：安康圣母堂',
    latin: 'Nocturne, Salute',
    artist: '詹姆斯·麦克尼尔·惠斯勒',
    year: '1879–80',
    medium: '蚀刻',
    caption: '刻痕轻得像没有落笔。天黑到某个程度，看见和想起就分不清了。',
    ratio: '1280 / 886',
  },
  {
    src: '/art/whistler-nocturne-venice.jpg',
    title: '夜曲',
    latin: 'Nocturne',
    artist: '詹姆斯·麦克尼尔·惠斯勒',
    year: '1879–80',
    medium: '蚀刻与干刻',
    caption: '惠斯勒被派去威尼斯画三个月，他待了十四个月。多出来的时间，都用来看水。',
    ratio: '1280 / 895',
  },
]

// 特展「夜曲」终幅：入夜第三刻度，最深的一格独挂收厅
export const NOCTURNE_FINALE = {
  src: '/art/whistler-nocturne-palaces.jpg',
  title: '夜曲：宫殿',
  latin: 'Nocturne: Palaces',
  artist: '詹姆斯·麦克尼尔·惠斯勒',
  year: '1879–80',
  medium: '蚀刻与干刻',
  caption: '宫殿夜里不接待人，只把一点灯火漏给运河。',
  ratio: '1280 / 1862',
}

// 出神室右墙：躺着望月的人，与左墙《闭眼》对望（ghost 制式，同 ROOM_ART 不带 ratio）
export const ROOM_ART_RIGHT = {
  src: '/art/carriere-contemplator.jpg',
  title: '沉思者',
  latin: 'The Contemplator',
  artist: '欧仁·卡里埃尔',
  year: '1901',
  medium: '布面油画',
  caption: '躺下来看月亮的人，很快就不再是在看月亮了。',
}

// 展品页出口过廊：卧游一卷，接住用户刚走完的轨迹
export const EXIT_SCROLL = {
  src: '/art/guo-xi-old-trees.jpg',
  title: '树色平远图',
  latin: 'Old Trees, Level Distance',
  artist: '郭熙（传）',
  year: '北宋 约1080',
  medium: '绢本设色 · 手卷（局部）',
  caption: '古人管这叫卧游——身子不动，让画替你走千里。你刚才那一趟，也算。',
  ratio: '1280 / 444',
}

// 页脚最后一盏灯：蛾找了半年的那盏
export const LAST_LAMP = {
  src: '/art/harunobu-plum-night.jpg',
  title: '夜里赏梅的女子',
  latin: 'Woman Admiring Plum Blossoms at Night',
  artist: '铃木春信',
  year: '约1766',
  medium: '锦绘（彩色木版）',
  caption: '闭馆前的最后一盏灯。她看她的梅，蛾看她的灯。',
  ratio: '1280 / 1939',
}

// ── 三期扩挂「一夜之间」（round3，2026-07）：雨雪厅 → 灯火厅 → 空房间 ──
// 挂序制度：每厅常量/数组序即挂序，勿重排；ratio = 落库像素

// 雨雪厅开厅独挂：骤雨拦桥
export const RAINSNOW_OPENER = {
  src: '/art/hiroshige-ohashi-shower.jpg',
  title: '大桥骤雨',
  latin: 'Sudden Shower over Shin-Ōhashi Bridge and Atake',
  artist: '歌川广重',
  year: '1857',
  medium: '锦绘（彩色木版）',
  caption: '满桥的人都在跑，只有江心撑筏的那个不跑。',
  ratio: '1280 / 1948',
}

// 变天并挂：暴云压城与雷雨将至
export const RAINSNOW_STORMS = [
  {
    src: '/art/el-greco-toledo.jpg',
    title: '托莱多风景',
    latin: 'View of Toledo',
    artist: '埃尔·格列柯',
    year: '约1599–1600',
    medium: '布面油画',
    caption: '全城都躲雨去了，只有他站在城外，把天看成了这样。',
    ratio: '1280 / 1447',
  },
  {
    src: '/art/heade-thunder-storm.jpg',
    title: '雷雨将至',
    latin: 'Approaching Thunder Storm',
    artist: '马丁·约翰逊·海德',
    year: '1859',
    medium: '布面油画',
    caption: '云黑透了他还坐着——雨来之前这几分钟，是白捡的。',
    ratio: '1280 / 813',
  },
]

// 暮雪小幅：册页改立轴，幅面小挂小（亮度为本轮最亮，以缩幅对冲）
export const RAINSNOW_DUSK = {
  src: '/art/buncho-evening-snow.jpg',
  title: '江天暮雪',
  latin: 'Evening Snow Blending River and Sky',
  artist: '谷文晁',
  year: '1788',
  medium: '纸本水墨设色 · 册页改装立轴',
  caption: '暮雪把江和天搅成一色，过桥的人不知道自己走在哪一半里。',
  ratio: '1280 / 784',
}

// 雪夜收厅：白灯笼把光交给灯火厅
export const RAINSNOW_NIGHTWALK = {
  src: '/art/utamaro-snow-night.jpg',
  title: '艺伎雪夜行',
  latin: 'Geisha Walking through the Snow at Night',
  artist: '喜多川歌麿',
  year: '约1797',
  medium: '锦绘（彩色木版）',
  caption: '伞上落雪，谁也不提；夜路长，正好各想各的。',
  ratio: '1280 / 1922',
}

// 灯火厅并挂开厅：公共的火与家常的灯
export const LAMPLIGHT_OPENERS = [
  {
    src: '/art/kiyochika-ikenohata-fireworks.jpg',
    title: '池之端花火',
    latin: 'Fireworks at Ikenohata',
    artist: '小林清亲',
    year: '1881（明治十四年）',
    medium: '锦绘（彩色木版）',
    caption: '花火开的那几秒，满岸的人同时忘了自己。',
    ratio: '1280 / 898',
  },
  {
    src: '/art/cassatt-under-lamp.jpg',
    title: '灯下',
    latin: 'Under the Lamp',
    artist: '玛丽·卡萨特',
    year: '约1882',
    medium: '软底蚀刻与飞尘',
    caption: '一盏灯管两个人：一个手上有活，另一个手上只有下巴。',
    ratio: '1400 / 1034',
  },
]

// 独对的烛
export const LAMPLIGHT_CANDLE = {
  src: '/art/la-tour-magdalen.jpg',
  title: '忏悔的抹大拉',
  latin: 'The Penitent Magdalen',
  artist: '乔治·德·拉图尔',
  year: '约1640',
  medium: '布面油画',
  caption: '烛火就在手边，她偏要看镜子里的那一朵。',
  ratio: '1280 / 1843',
}

// 收厅：全馆最暗一件，只剩一盏提灯
export const LAMPLIGHT_FINALE = {
  src: '/art/rembrandt-shepherds-night.jpg',
  title: '牧人来拜（夜景）',
  latin: 'The Adoration of the Shepherds: A Night Piece',
  artist: '伦勃朗·范·莱因',
  year: '约1657',
  medium: '蚀刻、干刻与雕凹线',
  caption: '一盏提灯照着睡着的人，打灯来的都不敢出声。',
  ratio: '1280 / 954',
}

// 空房间开厅：连人都不剩的房间
export const EMPTYROOMS_OPENER = {
  src: '/art/hammershoi-moonlight-strandgade.jpg',
  title: '月光，斯特兰街30号',
  latin: 'Moonlight, Strandgade 30',
  artist: '维尔赫姆·哈默修伊',
  year: '1900–1906',
  medium: '布面油画',
  caption: '月光把窗子印在地板上，没有人来，它自己待了一夜。',
  ratio: '1280 / 1022',
}

// 三联：看出去 → 望着你 → 回到暗处
export const EMPTYROOMS_TRIO = [
  {
    src: '/art/kiyochika-shinagawa-moon.jpg',
    title: '品川见越之月',
    latin: 'The Moon Beyond Shinagawa',
    artist: '小林清亲',
    year: '1884',
    medium: '锦绘（彩色木版）',
    caption: '屋里一盏，海上一轮。清亲把两种亮挂进同一个晚上。',
    ratio: '1280 / 1866',
  },
  {
    src: '/art/therbusch-scientist-candlelight.jpg',
    title: '烛光下的科学家',
    latin: 'A Scientist Seated at a Desk by Candlelight',
    artist: '安娜·多罗特娅·特尔布施',
    year: '1755',
    medium: '布面油画',
    caption: '实验做到一半，头靠上了手；他望着你，却谁也没看。',
    ratio: '1280 / 1583',
  },
  {
    src: '/art/rembrandt-student-candlelight.jpg',
    title: '烛光下的学生',
    latin: 'Student at a Table by Candlelight',
    artist: '伦勃朗·范·莱因',
    year: '约1642',
    medium: '蚀刻',
    caption: '书还摊着，烛还亮着，他的眼睛在暗处，不知回到了哪一年。',
    ratio: '1280 / 1415',
  },
]

// 收厅接页脚灯蛾：熄灯前的渐弱（深衬变体压中灰飞尘底）
export const EMPTYROOMS_FINALE = {
  src: '/art/goya-sleep-of-reason.jpg',
  title: '理性沉睡，心魔生焉',
  latin: 'El sueño de la razon produce monstruos',
  artist: '弗朗西斯科·戈雅',
  year: '1799',
  medium: '蚀刻与飞尘',
  caption: '他伏在案上睡着了，没想完的念头一只只长出了翅膀。',
  ratio: '1280 / 1792',
  plate: 'art-plate-deep',
}
