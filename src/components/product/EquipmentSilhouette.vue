<template>
  <svg viewBox="0 0 128 64" aria-hidden="true" focusable="false" fill="currentColor">
    <g v-if="category === 'drill-rigs'">
      <path d="M16 9h8v38h-8zM26 5h2v46h-2zM31 12h2v37h-2zM23 31l22 10-3 5-20-11zM40 38h15l5-9h27l8 6v15H40zM97 38h11v12H97z"/>
      <rect x="37" y="50" width="73" height="10" rx="5"/>
      <path class="detail" d="M44 55h59M60 36h24m-24 4h24"/>
    </g>
    <g v-else-if="category === 'road-rollers'">
      <path d="M11 42V28h30l5-20h31l5 26h20v6H69v10H50l-6-8z"/>
      <path class="hub" d="M51 13h20l4 16H47z"/>
      <circle cx="30" cy="46" r="14"/><circle class="hub" cx="30" cy="46" r="6"/>
      <circle cx="94" cy="44" r="17"/><circle class="hub" cx="94" cy="44" r="12"/>
    </g>
    <g v-else-if="category === 'pavers'">
      <path d="M10 45h16V28h16V12h-7V8h45v4h-7v17h10l3-8h35l-13 25H29v9H6z"/>
      <path class="hub" d="M46 12h23v16H46z"/>
      <rect x="33" y="47" width="67" height="13" rx="6"/><path class="detail" d="M41 54h50"/>
    </g>
    <g v-else-if="category === 'cold-planers'">
      <path d="M6 47V28h22V13h-5V9h38v4h-6v15h16l8 10 42-28 3 6-46 31z"/>
      <path class="hub" d="M32 13h19v15H32z"/>
      <rect x="9" y="49" width="24" height="11" rx="5"/><rect x="54" y="49" width="24" height="11" rx="5"/>
      <circle cx="43" cy="51" r="9"/>
    </g>
    <g v-else-if="category === 'mixing-plants'">
      <path d="M9 9l10-5 10 5v26l-8 10h-4L9 35zm24 0 10-5 10 5v26l-8 10h-4l-8-10zM60 17h27v24H60zM88 27l26 24-3 4-23-21zM9 36h3v24H9zm41 0h3v24h-3zm10 6h4v18h-4zm23 0h4v18h-4zM98 44h25l-5 15h-15z"/>
      <path class="detail" d="M9 12h44M9 31h44M60 24h27M60 35h27"/>
    </g>
    <g v-else-if="category === 'excavators'">
      <path d="M59 34h18l7-11h19l5 13 11 4v10H58zM73 38 55 15 45 13 27 40l-6-3L40 7l19 2 23 27zM21 35l6 4-8 16-6-2zM10 50l13 4 4 7H11l-6-5z"/>
      <rect x="55" y="51" width="67" height="11" rx="5.5"/>
      <path class="detail" d="M85 28h14l3 10H82zM62 56h53"/>
    </g>
    <g v-else-if="category === 'loaders'">
      <path d="M9 37l9-7h19l4-14h21l7 23 9 4-4 8H11zM71 39l24-12 11 12-5 5-9-8-17 11zM103 39h10v10l12 7H98l-3-6z"/>
      <circle cx="28" cy="50" r="12"/><circle cx="66" cy="50" r="12"/>
      <path class="detail" d="M45 21h13l5 15H42z"/><circle class="hub" cx="28" cy="50" r="4"/><circle class="hub" cx="66" cy="50" r="4"/>
    </g>
    <g v-else-if="category === 'bulldozers'">
      <path d="M13 38h17l2-20h25l5 16h25l10 10v8H13zM84 44l22-7 3 8-22 8zM108 32h12l-2 20 7 7h-23z"/>
      <rect x="9" y="46" width="87" height="16" rx="8"/>
      <path class="detail" d="M37 23h16l4 13H35zM18 54h69"/>
    </g>
    <g v-else-if="category === 'motor-graders'">
      <path d="M8 36h23l4-17h20l6 18 38-2 16 8v7H47L7 47zM70 40h6l-5 14h-6zM56 52l29-5 2 6-29 5z"/>
      <circle cx="18" cy="51" r="10"/><circle cx="41" cy="51" r="10"/><circle cx="108" cy="51" r="10"/>
      <path class="detail" d="M39 24h12l4 12H38z"/><circle class="hub" cx="18" cy="51" r="3"/><circle class="hub" cx="41" cy="51" r="3"/><circle class="hub" cx="108" cy="51" r="3"/>
    </g>
    <g v-else-if="category === 'mining-trucks'">
      <path d="M4 13h91v7H81L67 38H16zM16 36h69l4-13h21l8 15v12H15z"/>
      <circle cx="31" cy="49" r="13"/><circle cx="101" cy="49" r="13"/>
      <path class="detail" d="M94 27h13l5 9H91zM17 22h51l-8 11H22z"/><circle class="hub" cx="31" cy="49" r="5"/><circle class="hub" cx="101" cy="49" r="5"/>
    </g>
    <g v-else-if="category === 'specialty-trucks'">
      <path d="M11 44h103v8H11zM86 24h21l12 14v13H86zM8 35c0-9 7-14 15-14h43c9 0 16 5 16 14s-7 13-16 13H23c-8 0-15-4-15-13zM31 17h13v5H31z"/>
      <circle cx="24" cy="52" r="9"/><circle cx="47" cy="52" r="9"/><circle cx="105" cy="52" r="9"/>
      <path class="detail" d="M92 29h12l8 10H92zM23 28h46"/>
      <circle class="hub" cx="24" cy="52" r="3"/><circle class="hub" cx="47" cy="52" r="3"/><circle class="hub" cx="105" cy="52" r="3"/>
    </g>
    <g v-else-if="category === 'crushing-screening'">
      <path d="M8 15h49L47 31H19zM23 29h32l14 8v13H18V39zM60 42l56-26 4 6-56 27zM84 30h4v21h-4zM107 21h4v25h-4zM64 48h53v4H64z"/>
      <rect x="14" y="51" width="60" height="10" rx="5"/>
      <path class="detail" d="M21 56h46M29 36h18l4 7H29zM71 42l43-20"/>
    </g>
    <g v-else-if="category === 'feeding-conveying'">
      <path d="m9 39 104-24 8 5-108 27zM29 42h5v17h-5zM99 25h5v34h-5zM23 59h17v3H23zM93 59h18v3H93zM15 28h25l-7 9-14 3z"/>
      <path class="detail" d="m19 40 94-21M36 43l12-4-8 7zm23-6 12-4-8 7zm23-6 12-4-8 7z"/>
      <path d="m31 55 66-25 2 3-66 25z"/>
    </g>
    <g v-else-if="category === 'mineral-processing'">
      <path d="M19 25h89l-8 25H28zM33 49h5v12h-5zM89 49h5v12h-5zM34 17h60v4H34zM42 20h4v8h-4zM82 20h4v8h-4zM60 8h12v20H60zM58 6h16v4H58z"/>
      <path class="detail" d="M30 33h67M36 39h55M63 14h6"/>
    </g>
    <g v-else-if="category === 'dewatering-drying'">
      <path d="M9 28h109v6H9zM18 44h91v5H18zM17 24h9v29h-9zM103 22h9v31h-9zM22 49h5v13h-5zM100 49h5v13h-5zM33 20h63v26H33zM112 32h12v10h-12z"/>
      <path class="detail" d="M40 23v20m8-20v20m8-20v20m8-20v20m8-20v20m8-20v20m8-20v20"/>
    </g>
    <g v-else-if="category === 'power-air'">
      <path d="M8 53h112v8H8zM12 18h26v36H12zM38 31h63v23H38zM45 24h22v12H45zM73 22h18v13H73zM101 30h14v24h-14zM89 13h19v5H89zM102 17h5v16h-5z"/>
      <path class="detail" d="M19 25h12m-12 6h12m-12 6h12m-12 6h12m15-5h45m-45 6h45m-45 6h45"/>
    </g>
    <g v-else-if="category === 'mining-pumps'">
      <path d="M11 54h108v7H11zM15 33h28v12H15zM39 22h48v31H39zM83 30h31v17H83zM110 26h6v25h-6zM57 12h22v6H57zM61 17h14v12H61zM47 50h8v6h-8zM78 50h8v6h-8z"/>
      <path class="detail" d="M45 27v21m7-21v21m7-21v21m7-21v21m7-21v21m7-21v21M90 34h15m-15 6h15"/>
    </g>
    <g v-else-if="category === 'large-forklifts'">
      <path d="M8 39l8-10h22l6-20h30l11 29v14H8zM89 6h8v48h-8zM101 10h4v45h-4zM96 49h11v4h16v5H96z"/>
      <circle cx="27" cy="51" r="11"/><circle cx="73" cy="48" r="14"/>
      <path class="detail" d="M48 15h22l7 20H42zM15 38h20M85 39h4"/>
      <circle class="hub" cx="27" cy="51" r="4"/><circle class="hub" cx="73" cy="48" r="5"/>
    </g>
    <g v-else-if="category === 'small-forklifts'">
      <path d="M25 39h30v-5h18l10 8v12H25l-5-7zM33 38l4-23h31l5 24h-5l-4-19H42l-4 18zM53 29h6v12h-6zM85 11h6v43h-6zM94 14h3v43h-3zM91 51h8v4h14v4H91z"/>
      <circle cx="37" cy="53" r="9"/><circle cx="73" cy="52" r="10"/>
      <circle class="hub" cx="37" cy="53" r="3"/><circle class="hub" cx="73" cy="52" r="3"/>
    </g>
    <g v-else-if="category === 'forklift-parts'">
      <circle cx="44" cy="33" r="19"/>
      <path d="M40 9h8v9h-8zM40 48h8v9h-8zM20 29h9v8h-9zM59 29h9v8h-9zM24 18l6-6 7 7-6 6zM57 47l6-6 7 7-6 6zM24 48l7-7 6 6-7 7zM57 19l7-7 6 6-7 7z"/>
      <circle class="hub" cx="44" cy="33" r="8"/>
      <circle cx="90" cy="42" r="17"/><circle class="hub" cx="90" cy="42" r="9"/>
      <circle cx="90" cy="42" r="4"/>
    </g>
    <g v-else-if="category === 'attachments-accessories'">
      <path d="M23 14h58v8H23zM23 31h58v6H23zM28 22h7v9h-7zM69 22h7v9h-7zM35 19h8v28l28 11-2 5-34-11zM58 19h8v23l38 11-2 5-44-11z"/>
      <path class="detail" d="M26 18h52M39 24v22m23-22v17"/>
    </g>
    <g v-else-if="category === 'tools-consumables'">
      <path d="M21 28h49l4 8v21H17V36zM33 27v-8c0-4 3-7 7-7h10c4 0 7 3 7 7v8h-5v-8c0-1-1-2-2-2H40c-1 0-2 1-2 2v8zM87 22h15v7l5 6v22H82V35l5-6zM89 15h11v5H89z"/>
      <path class="detail" d="M19 39h53M88 39h13v10H88z"/>
      <rect class="hub" x="42" y="37" width="7" height="7" rx="1"/>
    </g>
  </svg>
</template>

<script setup lang="ts">
import type { EquipmentCategory } from '../../catalog/equipment'

defineProps<{ category: EquipmentCategory }>()
</script>

<style scoped>
.detail {
  fill: none;
  stroke: var(--category-surface);
  stroke-width: 1.5;
}

.hub {
  fill: var(--category-surface);
}
</style>
