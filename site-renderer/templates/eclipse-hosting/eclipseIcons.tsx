import React from 'react'

type SvgProps = React.SVGProps<SVGSVGElement>

export function CloseIcon({ className, width = 16, height = 16, ...props }: SvgProps) {
  return (
    <svg width={width} height={height} viewBox="0 0 24 24" fill="none" className={className} {...props}>
      <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChevronDownIcon({ className, ...props }: SvgProps) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
    </svg>
  )
}

export function CheckIcon({ className, ...props }: SvgProps) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20" {...props}>
      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
    </svg>
  )
}

export function SunIcon({ className, ...props }: SvgProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className={className} {...props}>
      <path d="M12 18.5C15.5899 18.5 18.5 15.5899 18.5 12C18.5 8.41015 15.5899 5.5 12 5.5C8.41015 5.5 5.5 8.41015 5.5 12C5.5 15.5899 8.41015 18.5 12 18.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 2V3.5M12 20.5V22M4.22 4.22L5.28 5.28M18.72 18.72L19.78 19.78M2 12H3.5M20.5 12H22M4.22 19.78L5.28 18.72M18.72 5.28L19.78 4.22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function MenuIcon({ className, ...props }: SvgProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className={className} {...props}>
      <path d="M3 12H21M3 6H21M3 18H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function MobileDividerLine({ idSuffix = 'a', className, ...props }: SvgProps & { idSuffix?: string }) {
  const gradId = `tpl_eclipse_mob_${idSuffix}`
  return (
    <svg width="983" height="2" viewBox="0 0 983 2" fill="none" className={className} {...props}>
      <line y1="1" x2="982.051" y2="1" stroke={`url(#${gradId})`} strokeWidth="2" />
      <defs>
        <linearGradient id={gradId} x1="118" y1="2" x2="886" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0.309896" stopColor="#9A9A9A" stopOpacity="0.43" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function VerticalSideGlowLine({ side = 'r', className, ...props }: SvgProps & { side?: 'l' | 'r' }) {
  const gradId = `tpl_eclipse_side_${side}`
  return (
    <svg width="4" height="952" viewBox="0 0 4 952" fill="none" className={className} {...props}>
      <line x1="2" x2="2" y2="982.051" stroke={`url(#${gradId})`} strokeWidth="4" />
      <defs>
        <linearGradient id={gradId} x1="-2.09511e-08" y1="118" x2="-1.34708e-08" y2="886" gradientUnits="userSpaceOnUse">
          <stop stopOpacity="0" />
          <stop offset="0.5" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.74" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function ChevronRightSmallIcon({ className, ...props }: SvgProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function StarDecorIcon({ className, ...props }: SvgProps) {
  return (
    <svg width="54" height="51" viewBox="0 0 54 51" fill="none" className={className} {...props}>
      <path d="M26.6296 0L32.916 19.3475H53.2592L36.8012 31.305L43.0876 50.6525L26.6296 38.695L10.1716 50.6525L16.458 31.305L0 19.3475H20.3432L26.6296 0Z" fill="currentColor" />
    </svg>
  )
}

export function DomainFolderTabSvg({ className, ...props }: SvgProps) {
  return (
    <svg width="814" height="38" viewBox="0 0 814 38" fill="none" className={className} {...props}>
      <path d="M813.223 38H0V35C0 15.67 15.67 0 35 0H756.087L813.223 38Z" fill="white" />
    </svg>
  )
}

export function SearchIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true" className={className} height="1em" width="1em" {...props}>
      <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
    </svg>
  )
}

export function GamesBarsSvg({ className, ...props }: SvgProps) {
  return (
    <svg width="471" height="45" viewBox="0 0 471 45" fill="none" className={className} {...props}>
      <rect x="471" y="45" width="471" height="17" rx="8.5" transform="rotate(180 471 45)" fill="url(#tpl_eclipse_bars_a)" />
      <rect x="380" y="17" width="380" height="17" rx="8.5" transform="rotate(180 380 17)" fill="url(#tpl_eclipse_bars_b)" />
      <defs>
        <linearGradient id="tpl_eclipse_bars_a" x1="471" y1="53.5" x2="942" y2="53.5" gradientUnits="userSpaceOnUse">
          <stop offset="0.5" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.51" />
          <stop offset="1" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tpl_eclipse_bars_b" x1="380" y1="25.5" x2="760" y2="25.5" gradientUnits="userSpaceOnUse">
          <stop offset="0.5" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.51" />
          <stop offset="1" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function RefreshConnectionsIcon({ className, ...props }: SvgProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 21h5v-5" />
    </svg>
  )
}

export function LocationHeaderLinesSvg({ className, ...props }: SvgProps) {
  return (
    <svg width="1122" height="50" viewBox="0 0 1122 50" fill="none" className={className} {...props}>
      <rect x="483" y="26" width="483" height="3" rx="1.5" transform="rotate(-180 483 26)" fill="url(#tpl_eclipse_loc_0)" />
      <rect x="513" y="40" width="464" height="3" rx="1.5" transform="rotate(-180 513 40)" fill="url(#tpl_eclipse_loc_1)" />
      <rect x="513" y="12" width="464" height="3" rx="1.5" transform="rotate(-180 513 12)" fill="url(#tpl_eclipse_loc_2)" />
      <rect x="639" y="22" width="483" height="3" rx="1.5" fill="url(#tpl_eclipse_loc_3)" />
      <rect x="609.04" y="8" width="464" height="3" rx="1.5" fill="url(#tpl_eclipse_loc_4)" />
      <rect x="609" y="36" width="464" height="3" rx="1.5" fill="url(#tpl_eclipse_loc_5)" />
      <path d="M561 0C551.075 0 543 7.66212 543 17.0765C543 21.56 545.06 27.5222 549.122 34.7982C552.385 40.6399 556.159 45.9225 558.122 48.5509C558.454 49 558.888 49.3653 559.388 49.617C559.889 49.8688 560.442 50 561.003 50C561.565 50 562.118 49.8688 562.618 49.617C563.119 49.3653 563.553 49 563.885 48.5509C565.844 45.9225 569.622 40.6399 572.885 34.7982C576.94 27.5245 579 21.5622 579 17.0765C579 7.66212 570.925 0 561 0ZM561 25.0009C559.576 25.0009 558.184 24.582 557 23.7971C555.816 23.0122 554.893 21.8966 554.348 20.5914C553.803 19.2861 553.661 17.8499 553.938 16.4643C554.216 15.0786 554.902 13.8058 555.909 12.8069C556.916 11.8079 558.199 11.1276 559.595 10.8519C560.992 10.5763 562.44 10.7178 563.755 11.2584C565.071 11.7991 566.195 12.7146 566.987 13.8893C567.778 15.064 568.2 16.445 568.2 17.8578C568.198 19.7516 567.439 21.5673 566.089 22.9065C564.739 24.2456 562.909 24.9989 561 25.0009Z" fill="currentColor" fillOpacity="0.53" />
      <defs>
        <linearGradient id="tpl_eclipse_loc_0" x1="483" y1="27.5" x2="966" y2="27.5" gradientUnits="userSpaceOnUse">
          <stop className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.37" />
          <stop offset="1" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tpl_eclipse_loc_1" x1="513" y1="41.5" x2="977" y2="41.5" gradientUnits="userSpaceOnUse">
          <stop className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.37" />
          <stop offset="1" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tpl_eclipse_loc_2" x1="513" y1="13.5" x2="977" y2="13.5" gradientUnits="userSpaceOnUse">
          <stop className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.37" />
          <stop offset="1" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tpl_eclipse_loc_3" x1="639" y1="23.5" x2="1122" y2="23.5" gradientUnits="userSpaceOnUse">
          <stop className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.37" />
          <stop offset="1" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tpl_eclipse_loc_4" x1="609.04" y1="9.5" x2="1073.04" y2="9.5" gradientUnits="userSpaceOnUse">
          <stop className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.37" />
          <stop offset="1" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tpl_eclipse_loc_5" x1="609" y1="37.5" x2="1073" y2="37.5" gradientUnits="userSpaceOnUse">
          <stop className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0.37" />
          <stop offset="1" className="tpl-eclipse-svg-sides" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function FlagIcon({ country, className = 'w-5 h-auto rounded-[2px]' }: { country: string; className?: string }) {
  if (country === 'de') {
    return (
      <svg viewBox="0 0 513 342" className={className}>
        <path fill="#D80027" d="M0 0h513v342H0z" />
        <path d="M0 0h513v114H0z" />
        <path fill="#FFDA44" d="M0 228h513v114H0z" />
      </svg>
    )
  }
  if (country === 'us') {
    return (
      <svg viewBox="0 0 513 342" className={className}>
        <path fill="#FFF" d="M0 0h513v342H0z" />
        <path d="M0 0h513v26.3H0zm0 52.6h513v26.3H0zm0 52.6h513v26.3H0zm0 52.6h513v26.3H0zm0 52.7h513v26.3H0zm0 52.6h513v26.3H0zm0 52.6h513V342H0z" fill="#D80027" />
        <path fill="#2E52B2" d="M0 0h256.5v184.1H0z" />
        <path d="m47.8 138.9-4-12.8-4.4 12.8H26.2l10.7 7.7-4 12.8 10.9-7.9 10.6 7.9-4.1-12.8 10.9-7.7zm56.3 0-4.1-12.8-4.2 12.8H82.6l10.7 7.7-4 12.8 10.7-7.9 10.8 7.9-4-12.8 10.7-7.7zm56.5 0-4.3-12.8-4 12.8h-13.5l11 7.7-4.2 12.8 10.7-7.9 11 7.9-4.2-12.8 10.7-7.7zm56.2 0-4-12.8-4.2 12.8h-13.3l10.8 7.7-4 12.8 10.7-7.9 10.8 7.9-4.3-12.8 11-7.7zM100 75.3l-4.2 12.8H82.6L93.3 96l-4 12.6 10.7-7.8 10.8 7.8-4-12.6 10.7-7.9h-13.4zm-56.2 0-4.4 12.8H26.2L36.9 96l-4 12.6 10.9-7.8 10.6 7.8L50.3 96l10.9-7.9H47.8zm112.5 0-4 12.8h-13.5l11 7.9-4.2 12.6 10.7-7.8 11 7.8-4.2-12.6 10.7-7.9h-13.2zm56.5 0-4.2 12.8h-13.3l10.8 7.9-4 12.6 10.7-7.8 10.8 7.8-4.3-12.6 11-7.9h-13.5zm-169-50.6-4.4 12.6H26.2l10.7 7.9-4 12.7L43.8 50l10.6 7.9-4.1-12.7 10.9-7.9H47.8zm56.2 0-4.2 12.6H82.6l10.7 7.9-4 12.7L100 50l10.8 7.9-4-12.7 10.7-7.9h-13.4zm56.3 0-4 12.6h-13.5l11 7.9-4.2 12.7 10.7-7.9 11 7.9-4.2-12.7 10.7-7.9h-13.2zm56.5 0-4.2 12.6h-13.3l10.8 7.9-4 12.7 10.7-7.9 10.8 7.9-4.3-12.7 11-7.9h-13.5z" fill="#FFF" />
      </svg>
    )
  }
  if (country === 'sg') {
    return (
      <svg viewBox="0 85.333 512 341.333" className={className}>
        <path fill="#FFF" d="M0 85.337h512v341.326H0z" />
        <path fill="#D80027" d="M0 85.337h512V256H0z" />
        <g fill="#FFF">
          <path d="M83.478 170.666c0-24.865 17.476-45.637 40.812-50.734a52.059 52.059 0 0 0-11.13-1.208c-28.688 0-51.942 23.254-51.942 51.941s23.255 51.942 51.942 51.942c3.822 0 7.543-.425 11.13-1.208-23.336-5.095-40.812-25.867-40.812-50.733zm66.783-48.231 3.684 11.337h11.921l-9.645 7.007 3.684 11.337-9.644-7.006-9.645 7.006 3.685-11.337-9.645-7.007h11.921z" />
          <path d="m121.344 144.696 3.683 11.337h11.921l-9.645 7.007 3.684 11.337-9.643-7.006-9.645 7.006 3.685-11.337-9.645-7.007h11.921zm57.834 0 3.684 11.337h11.921l-9.645 7.007 3.684 11.337-9.644-7.006-9.644 7.006 3.685-11.337-9.645-7.007h11.921zm-11.131 33.391 3.684 11.337h11.921l-9.644 7.007 3.684 11.337-9.645-7.006-9.643 7.006 3.684-11.337-9.644-7.007h11.92zm-35.573 0 3.683 11.337h11.921l-9.644 7.007 3.684 11.337-9.644-7.006-9.644 7.006 3.684-11.337-9.644-7.007h11.92z" />
        </g>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 513 342" className={className}>
      <path fill="#10338c" d="M0 0h513v342H0z" />
      <g fill="#FFF">
        <path d="M188 212.6l11 22.9 24.7-5.7-11 22.8 19.9 15.8-24.8 5.6.1 25.4-19.9-15.9-19.8 15.9.1-25.4-24.8-5.6 19.9-15.8-11.1-22.8 24.8 5.7zm197.9 28.5 5.2 10.9 11.8-2.7-5.3 10.9 9.5 7.5-11.8 2.6v12.2l-9.4-7.6-9.5 7.6.1-12.2-11.8-2.6 9.5-7.5-5.3-10.9 11.8 2.7zm-48.6-116 5.2 10.9 11.8-2.7-5.3 10.9 9.5 7.5-11.8 2.7v12.1l-9.4-7.6-9.5 7.6.1-12.1-11.9-2.7 9.5-7.5-5.3-10.9L332 136zm48.6-66.2 5.2 10.9 11.8-2.7-5.3 10.9 9.5 7.5-11.8 2.7v12.1l-9.4-7.6-9.5 7.6.1-12.1-11.8-2.7 9.5-7.5-5.3-10.9 11.8 2.7zm42.5 49.7 5.2 10.9 11.8-2.7-5.3 10.9 9.5 7.5-11.8 2.6V150l-9.4-7.6-9.5 7.6v-12.2l-11.8-2.6 9.5-7.5-5.3-10.9 11.8 2.7zM398 166.5l4.1 12.7h13.3l-10.8 7.8 4.2 12.7-10.8-7.9-10.8 7.9 4.1-12.7-10.7-7.8h13.3z" />
        <path d="M254.8 0v30.6l-45.1 25.1h45.1V115h-59.1l59.1 32.8v22.9h-26.7l-73.5-40.9v40.9H99v-48.6l-87.4 48.6H-1.2v-30.6L44 115H-1.2V55.7h59.1L-1.2 22.8V0h26.7L99 40.8V0h55.6v48.6L242.1 0z" />
      </g>
      <path fill="#D80027" d="M142.8 0h-32v69.3h-112v32h112v69.4h32v-69.4h112v-32h-112z" />
    </svg>
  )
}

export function FaqFolderTabSvg({ className, ...props }: SvgProps) {
  return (
    <svg width="705" height="37" viewBox="0 0 705 37" className={className} {...props}>
      <path d="M700.986 34.3945L701.018 37H0V20C0 8.95431 8.95431 0 20 0H648L700.986 34.3945ZM705 37H702.977L704.963 36.9756L705 37Z" fill="currentColor" />
      <rect width="702" height="2" rx="1" transform="matrix(-1 0 0 1 702 35)" fill="url(#tpl_eclipse_tab_line)" fillOpacity="0.2" />
      <defs>
        <linearGradient id="tpl_eclipse_tab_line" x1="0" y1="1" x2="702" y2="1" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C5C5C5" stopOpacity="0.35" />
          <stop offset="1" stopColor="#737373" stopOpacity="0.24" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function AmdCpuIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 16 16" className={className} height="1em" width="1em" {...props}>
      <path d="m.334 0 4.358 4.359h7.15v7.15l4.358 4.358V0zM.2 9.72l4.487-4.488v6.281h6.28L6.48 16H.2z" />
    </svg>
  )
}

export function IntelCpuIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 24 24" className={className} height="1em" width="1em" {...props}>
      <path d="M20.42 7.345v9.18h1.651v-9.18zM0 7.475v1.737h1.737V7.474zm9.78.352v6.053c0 .513.044.945.13 1.292.087.34.235.618.44.828.203.21.475.359.803.451.334.093.754.136 1.255.136h.216v-1.533c-.24 0-.445-.012-.593-.037a.672.672 0 0 1-.39-.173.693.693 0 0 1-.173-.377 4.002 4.002 0 0 1-.037-.606v-2.182h1.193v-1.416h-1.193V7.827zm-3.505 2.312c-.396 0-.76.08-1.082.241-.327.161-.6.384-.822.668l-.087.117v-.902H2.658v6.256h1.639v-3.214c.018-.588.16-1.02.433-1.299.29-.297.642-.445 1.044-.445.476 0 .841.149 1.082.433.235.284.359.686.359 1.2v3.324h1.663V12.97c.006-.89-.229-1.595-.686-2.09-.458-.495-1.1-.742-1.917-.742zm10.065.006a3.252 3.252 0 0 0-2.306.946c-.29.29-.525.637-.692 1.033a3.145 3.145 0 0 0-.254 1.273c0 .452.08.878.241 1.274.161.395.39.742.674 1.032.284.29.637.526 1.045.693.408.173.86.26 1.342.26 1.397 0 2.262-.637 2.782-1.23l-1.187-.904c-.248.297-.841.699-1.583.699-.464 0-.847-.105-1.138-.321a1.588 1.588 0 0 1-.593-.872l-.019-.056h4.915v-.587c0-.451-.08-.872-.235-1.267a3.393 3.393 0 0 0-.661-1.033 3.013 3.013 0 0 0-1.02-.692 3.345 3.345 0 0 0-1.311-.248zm-16.297.118v6.256h1.651v-6.256zm16.278 1.286c1.132 0 1.664.797 1.664 1.255l-3.32.006c0-.458.525-1.255 1.656-1.261z" />
    </svg>
  )
}

export function RedCloseIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true" className={className} height="1em" width="1em" {...props}>
      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  )
}

export function FaqChevronIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true" className={className} height="1em" width="1em" {...props}>
      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  )
}

export function StarRatingIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true" className={className} height="1em" width="1em" {...props}>
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  )
}

export function ArrowRightIcon({ className, ...props }: SvgProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  )
}

export function CtaLightningSvg({ className, ...props }: SvgProps) {
  return (
    <svg width="252" height="281" viewBox="0 0 252 681" fill="none" className={className} {...props}>
      <line x1="251.442" y1="0.233542" x2="64.4421" y2="354.234" stroke="currentColor" />
      <line x1="187.442" y1="326.234" x2="0.442108" y2="680.234" stroke="currentColor" />
      <line x1="63.889" y1="353.512" x2="186.889" y2="325.512" stroke="currentColor" />
    </svg>
  )
}

export function DiscordIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 640 512" className={className} height="1em" width="1em" {...props}>
      <path d="M524.531,69.836a1.5,1.5,0,0,0-.764-.7A485.065,485.065,0,0,0,404.081,32.03a1.816,1.816,0,0,0-1.923.91,337.461,337.461,0,0,0-14.9,30.6,447.848,447.848,0,0,0-134.426,0,309.541,309.541,0,0,0-15.135-30.6,1.89,1.89,0,0,0-1.924-.91A483.689,483.689,0,0,0,116.085,69.137a1.712,1.712,0,0,0-.788.676C39.068,183.651,18.186,294.69,28.43,404.354a2.016,2.016,0,0,0,.765,1.375A487.666,487.666,0,0,0,176.02,479.918a1.9,1.9,0,0,0,2.063-.676A348.2,348.2,0,0,0,208.12,430.4a1.86,1.86,0,0,0-1.019-2.588,321.173,321.173,0,0,1-45.868-21.853,1.885,1.885,0,0,1-.185-3.126c3.082-2.309,6.166-4.711,9.109-7.137a1.819,1.819,0,0,1,1.9-.256c96.229,43.917,200.41,43.917,295.5,0a1.812,1.812,0,0,1,1.924.233c2.944,2.426,6.027,4.851,9.132,7.16a1.884,1.884,0,0,1-.162,3.126,301.407,301.407,0,0,1-45.89,21.83,1.875,1.875,0,0,0-1,2.611,391.055,391.055,0,0,0,30.014,48.815,1.864,1.864,0,0,0,2.063.7A486.048,486.048,0,0,0,610.7,405.729a1.882,1.882,0,0,0,.765-1.352C623.729,277.594,590.933,167.465,524.531,69.836ZM222.491,337.58c-28.972,0-52.844-26.587-52.844-59.239S193.056,219.1,222.491,219.1c29.665,0,53.306,26.82,52.843,59.239C275.334,310.993,251.924,337.58,222.491,337.58Zm195.38,0c-28.971,0-52.843-26.587-52.843-59.239S388.437,219.1,417.871,219.1c29.667,0,53.307,26.82,52.844,59.239C470.715,310.993,447.538,337.58,417.871,337.58Z" />
    </svg>
  )
}

export function TwitterIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 512 512" className={className} height="1em" width="1em" {...props}>
      <path d="M459.37 151.716c.325 4.548.325 9.097.325 13.645 0 138.72-105.583 298.558-298.558 298.558-59.452 0-114.68-17.219-161.137-47.106 8.447.974 16.568 1.299 25.34 1.299 49.055 0 94.213-16.568 130.274-44.832-46.132-.975-84.792-31.188-98.112-72.772 6.498.974 12.995 1.624 19.818 1.624 9.421 0 18.843-1.3 27.614-3.573-48.081-9.747-84.143-51.98-84.143-102.985v-1.299c13.969 7.797 30.214 12.67 47.431 13.319-28.264-18.843-46.781-51.005-46.781-87.391 0-19.492 5.197-37.36 14.294-52.954 51.655 63.675 129.3 105.258 216.365 109.807-1.624-7.797-2.599-15.918-2.599-24.04 0-57.828 46.782-104.934 104.934-104.934 30.213 0 57.502 12.67 76.67 33.137 23.715-4.548 46.456-13.32 66.599-25.34-7.798 24.366-24.366 44.833-46.132 57.827 21.117-2.273 41.584-8.122 60.426-16.243-14.292 20.791-32.161 39.308-52.628 54.253z" />
    </svg>
  )
}

export function GitHubIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 496 512" className={className} height="1em" width="1em" {...props}>
      <path d="M165.9 397.4c0 2-2.3 3.6-5.2 3.6-3.3.3-5.6-1.3-5.6-3.6 0-2 2.3-3.6 5.2-3.6 3-.3 5.6 1.3 5.6 3.6zm-31.1-4.5c-.7 2 1.3 4.3 4.3 4.9 2.6 1 5.6 0 6.2-2s-1.3-4.3-4.3-5.2c-2.6-.7-5.5.3-6.2 2.3zm44.2-1.7c-2.9.7-4.9 2.6-4.6 4.9.3 2 2.9 3.3 5.9 2.6 2.9-.7 4.9-2.6 4.6-4.6-.3-1.9-3-3.2-5.9-2.9zM244.8 8C106.1 8 0 113.3 0 252c0 110.9 69.8 205.8 169.5 239.2 12.8 2.3 17.3-5.6 17.3-12.1 0-6.2-.3-40.4-.3-61.4 0 0-70 15-84.7-29.8 0 0-11.4-29.1-27.8-36.6 0 0-22.9-15.7 1.6-15.4 0 0 24.9 2 38.6 25.8 21.9 38.6 58.6 27.5 72.9 20.9 2.3-16 8.8-27.1 16-33.7-55.9-6.2-112.3-14.3-112.3-110.5 0-27.5 7.6-41.3 23.6-58.9-2.6-6.5-11.1-33.3 2.6-67.9 20.9-6.5 69 27 69 27 20-5.6 41.5-8.5 62.8-8.5s42.8 2.9 62.8 8.5c0 0 48.1-33.6 69-27 13.7 34.7 5.2 61.4 2.6 67.9 16 17.7 25.8 31.5 25.8 58.9 0 96.5-58.9 104.2-114.8 110.5 9.2 7.9 17 22.9 17 46.4 0 33.7-.3 75.4-.3 83.6 0 6.5 4.6 14.4 17.3 12.1C428.2 457.8 496 362.9 496 252 496 113.3 383.5 8 244.8 8z" />
    </svg>
  )
}

export function EmailIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true" className={className} height="1em" width="1em" {...props}>
      <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
      <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
    </svg>
  )
}

export function QuoteIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 512 512" className={className} height="1em" width="1em" {...props}>
      <path d="M464 256h-80v-64c0-35.3 28.7-64 64-64h8c13.3 0 24-10.7 24-24V56c0-13.3-10.7-24-24-24h-8c-88.4 0-160 71.6-160 160v240c0 26.5 21.5 48 48 48h128c26.5 0 48-21.5 48-48V304c0-26.5-21.5-48-48-48zm-288 0H96v-64c0-35.3 28.7-64 64-64h8c13.3 0 24-10.7 24-24V56c0-13.3-10.7-24-24-24h-8C71.6 32 0 103.6 0 192v240c0 26.5 21.5 48 48 48h128c26.5 0 48-21.5 48-48V304c0-26.5-21.5-48-48-48z" />
    </svg>
  )
}

export function ArrowUpIcon({ className, ...props }: SvgProps) {
  return (
    <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true" className={className} height="1em" width="1em" {...props}>
      <path fillRule="evenodd" d="M3.293 9.707a1 1 0 010-1.414l6-6a1 1 0 011.414 0l6 6a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L4.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
    </svg>
  )
}

export function PaletteIcon({ className, ...props }: SvgProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.555C21.965 6.012 17.461 2 12 2z" />
    </svg>
  )
}
