/**
 * Functional-tier icons (see client/CLAUDE.md §6), rendered as inline SVG so
 * they're part of the JS bundle and can never flash as their ligature names
 * (e.g. "man_3") the way an icon webfont does before it loads.
 *
 * Usage:
 *   <Icon name="warning" />
 *   <Icon name="star" filled />
 *
 * Sized at 1em and filled with currentColor, so the surrounding `font-size`
 * and `color` rules size and tint it exactly as they would a font glyph.
 * Always decorative (aria-hidden): give the enclosing control its own label.
 *
 * Paths: Material Symbols Sharp by Google (Apache License 2.0), weight 300,
 * grade 0, optical size 20, from google/material-design-icons
 * (symbols/web/<name>/materialsymbolssharp/<name>_wght300[fill1]_20px.svg).
 * To add an icon, copy the `d` attribute from that file into ICONS; take the
 * `fill1` variant for `filled`, which only icons that need it carry.
 */

import type { CSSProperties } from 'react';

interface IconPaths {
  outline?: string;
  filled?: string;
}

const ICONS = {
  block: {
    outline:
      'M480.07-116q-74.84 0-141.21-28.42t-116.18-78.21q-49.81-49.79-78.25-116.13Q116-405.1 116-479.93q0-75.84 28.42-141.71t78.21-115.68q49.79-49.81 116.13-78.25Q405.1-844 479.93-844q75.84 0 141.71 28.42t115.68 78.21q49.81 49.79 78.25 115.63Q844-555.9 844-480.07q0 74.84-28.42 141.21t-78.21 116.18q-49.79 49.81-115.63 78.25Q555.9-116 480.07-116Zm-.07-52q57.29 0 108.42-19.54 51.12-19.54 92.27-54.61L242.15-680.69q-34.69 41.15-54.42 92.27Q168-537.29 168-480q0 130 91 221t221 91Zm237.85-111.31q35.07-41.15 54.61-92.27Q792-422.71 792-480q0-130-91-221t-221-91q-57.43 0-108.68 19.35-51.24 19.34-92.01 54.8l438.54 438.54Z',
  },
  close: {
    outline:
      'M291-253.85 253.85-291l189-189-189-189L291-706.15l189 189 189-189L706.15-669l-189 189 189 189L669-253.85l-189-189-189 189Z',
  },
  cloud_done: {
    filled:
      'M429-327.85 619.15-518l-36.38-36.38L429.38-401l-68.76-68.77L323.85-433 429-327.85ZM240-212q-71.92 0-121.96-50.62Q68-313.23 68-385.15q0-71.39 52-123.04 52-51.66 123.92-50.12 17.23-82.69 82.7-136.19Q392.08-748 480-748q94.54 0 164.77 63.73T724-528v20h12.31q64.23-3.08 109.96 40.35Q892-424.23 892-360q0 61.92-43.04 104.96Q805.92-212 744-212H240Z',
  },
  cloud_upload: {
    outline:
      'M240-212q-71.92 0-121.96-51.03Q68-314.06 68-386.15q0-72.54 52.46-123.62t123.46-48.54q17.66-83.44 83.9-136.56Q394.06-748 480-748q98.64 0 171.32 62.68Q724-622.64 724-528v20h12.31q64.23-3.08 109.96 40.35Q892-424.23 892-361q0 62.34-42.65 105.67Q806.69-212 744.77-212H518.31q-27.01 0-45.66-18.65Q454-249.3 454-276.31v-187.08l-67 67.77-37.15-36.76L480-562.54l130.15 130.16L573-395.62l-67-67.77v187.08q0 4.62 3.85 8.46 3.84 3.85 8.46 3.85H744q40.32 0 68.16-27.77 27.84-27.78 27.84-68Q840-400 812.16-428q-27.84-28-68.16-28h-72v-72q0-73-57.5-120.5t-135-47.5Q402-696 348-639.5T283-504h-43.77q-48.56 0-83.89 35.2-35.34 35.2-35.34 85t35.14 84.8q35.15 35 84.86 35h132v52H240Zm240-236Z',
  },
  dangerous: {
    outline:
      'M349.46-164 164-350.46v-260.08L349.46-796h261.08L796-610.54v261.08L609.54-164H349.46ZM373-336.85l107-106 107 106L623.15-373l-106-107 106-107L587-623.15l-107 106-107-106L336.85-587l106 107-106 107L373-336.85ZM371-216h218l155-155v-218L588-744H371L216-589v218l155 155Zm109-264Z',
  },
  home: {
    outline:
      'M264-216h109.85v-237.69h212.3V-216H696v-348L480-726.77 264-564v348Zm-52 52v-426l268-201.77L748-590v426H534.15v-237.69h-108.3V-164H212Zm268-307.38Z',
  },
  info: {
    outline:
      'M454-298h52v-230h-52v230Zm25.79-290.46q11.94 0 20.23-8.08 8.29-8.08 8.29-20.02t-8.08-20.23q-8.08-8.28-20.02-8.28T459.98-637q-8.29 8.08-8.29 20.02t8.08 20.23q8.08 8.29 20.02 8.29Zm.55 472.46q-75.11 0-141.48-28.42-66.37-28.42-116.18-78.21-49.81-49.79-78.25-116.09Q116-405.01 116-480.39q0-75.38 28.42-141.25t78.21-115.68q49.79-49.81 116.09-78.25Q405.01-844 480.39-844q75.38 0 141.25 28.42t115.68 78.21q49.81 49.79 78.25 115.85Q844-555.45 844-480.34q0 75.11-28.42 141.48-28.42 66.37-78.21 116.18-49.79 49.81-115.85 78.25Q555.45-116 480.34-116Zm-.34-52q130 0 221-91t91-221q0-130-91-221t-221-91q-130 0-221 91t-91 221q0 130 91 221t221 91Zm0-312Z',
  },
  lock: {
    outline:
      'M212-116v-488h96v-96q0-71.6 50.27-121.8Q408.53-872 480.23-872q71.69 0 121.73 50.2Q652-771.6 652-700v96h96v488H212Zm52-52h432v-384H264v384Zm216.21-130q25.94 0 43.87-18.14Q542-334.27 542-360.21t-18.14-43.87Q505.73-422 479.79-422t-43.87 18.14Q418-385.73 418-359.79t18.14 43.87Q454.27-298 480.21-298ZM360-604h240v-96q0-50-35-85t-85-35q-50 0-85 35t-35 85v96Zm-96 436v-384 384Z',
  },
  man_3: {
    outline:
      'M412.62-106v-231.38h-67.39v-278.16h269.54v278h-67.39V-106H412.62ZM480-675.85l-89.85-89.84L480-855.54l89.85 89.85L480-675.85Z',
  },
  menu: {
    outline:
      'M164-278.62v-51.99h632v51.99H164ZM164-454v-52h632v52H164Zm0-175.39v-51.99h632v51.99H164Z',
  },
  star: {
    filled:
      'm273-185.54 55.31-231.77-183.46-155.92 240.61-20.92L480-812.84l94.54 219.69 240.61 19.92-183.46 155.92L687-185.54 480-308.46 273-185.54Z',
  },
  warning: {
    outline:
      'M82.62-164 480-824l397.38 660H82.62ZM175-216h610L480-724 175-216Zm304.79-55.69q11.94 0 20.23-8.08 8.29-8.08 8.29-20.02t-8.08-20.23q-8.08-8.29-20.02-8.29t-20.23 8.08q-8.29 8.08-8.29 20.02t8.08 20.23q8.08 8.29 20.02 8.29ZM454-376.31h52v-192h-52v192ZM480-470Z',
  },
} satisfies Record<string, IconPaths>;

export type IconName = keyof typeof ICONS;

interface Props {
  name: IconName;
  filled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function Icon({ name, filled = false, className, style }: Props) {
  const paths: IconPaths = ICONS[name];
  // Fall back to whichever variant exists, so an icon that ships only one
  // (e.g. star, always filled) renders regardless of the flag.
  const d = (filled ? (paths.filled ?? paths.outline) : (paths.outline ?? paths.filled))!;
  return (
    <svg
      className={className ? `icon ${className}` : 'icon'}
      style={style}
      viewBox="0 -960 960 960"
      width="1em"
      height="1em"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
