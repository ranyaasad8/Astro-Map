import astroMapLogo from '../../assets/astro-map-logo.svg'

function Logo({ className, alt = 'Astro Map' }: { className: string; alt?: string }) {
  return (
    <span className={`relative inline-block shrink-0 aspect-[254/60.896] ${className}`}>
      <img src={astroMapLogo} alt={alt} className="absolute inset-0 size-full" />
      <img
        src={astroMapLogo}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full opacity-95 [clip-path:inset(0_33%_0_41%)] [filter:brightness(0)_saturate(100%)_invert(80%)_sepia(22%)_saturate(1160%)_hue-rotate(224deg)_brightness(104%)_contrast(98%)]"
      />
    </span>
  )
}

export default Logo
