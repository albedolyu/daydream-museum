import { Link } from 'react-router-dom'

// 汉字站数：博物馆登记簿的数法
const CN_NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const cn = (n) => (n <= 10 ? CN_NUM[n] : String(n))

// 图录条目行：编号栏 + 题名/途经 + 右侧角标，hairline 分隔
// hover 射灯扫过（catalog-row），与展品页夜巡登记簿同一套语言
// no：登记号（馆方分配，终身不变——调用方负责稳定性）
export default function ExhibitCard({ item, no = 1, sample }) {
  // 入藏日期按访客本地时区呈现（库存 UTC，直切字符串会在凌晨错一天）
  const d = new Date(item.created_at)
  const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
  return (
    <Link
      to={`/exhibit/${item.id}`}
      viewTransition
      className="catalog-row group flex items-baseline gap-5 border-b border-brass/30 px-3 py-4"
    >
      {/* 编号栏：图录号 + 日期（移动端第三行放诚实角标） */}
      <span className="w-14 shrink-0">
        {/* 两套登记法：SP.=示范标本号（Specimen），No.=正典入藏号，全馆不重号 */}
        <span className="font-latin block text-[15px] tracking-[0.08em] text-brass-bright">
          {sample ? 'SP.' : 'No.'}{String(no).padStart(3, '0')}
        </span>
        <span className="font-latin mt-0.5 block text-[11px] tracking-[0.06em] text-plaster-dim/80">
          {date}
        </span>
        {sample && (
          <span className="font-hall mt-1 block text-[9px] leading-[1.5] tracking-[0.08em] text-plaster-dim/70 sm:hidden">
            示范·虚构
          </span>
        )}
      </span>

      <span className="min-w-0 flex-1">
        {/* 书名号起行做半字负缩进，题名左缘与途经行对齐 */}
        <h3
          className={`font-museum line-clamp-3 text-[17px] font-semibold leading-relaxed tracking-wide text-plaster transition-colors duration-300 group-hover:text-plaster-bright sm:line-clamp-2 ${
            item.title.startsWith('《') ? '-indent-[0.5em]' : ''
          }`}
        >
          {item.title}
        </h3>
        <p className="font-hall mt-1.5 flex text-xs leading-relaxed text-plaster-dim">
          <span className="min-w-0 truncate">途经 {item.topics.join(' · ')}</span>
          {item.stop_count > item.topics.length && (
            <span className="shrink-0">&nbsp;— 共{cn(item.stop_count)}站</span>
          )}
        </p>
      </span>

      {/* 右侧角标：馆藏示范 / 执念「第 N 次经过」 */}
      {sample ? (
        <span className="font-hall hidden shrink-0 self-center text-[10px] tracking-[0.1em] text-plaster-dim/70 sm:inline">
          示范 · 虚构
        </span>
      ) : item.obsession ? (
        <span className="font-hall flex shrink-0 items-center gap-1.5 self-center text-[10px] tracking-[0.08em] text-plaster-dim">
          <span aria-hidden className="h-1 w-1 rounded-full bg-lamp" />
          第 {item.obsession.count} 次经过
        </span>
      ) : null}
    </Link>
  )
}
