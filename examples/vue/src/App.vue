<template>
  <main>
    <header class="layout"><h1>Resize the window</h1></header>
    <div class="box scale">vw(300), mobile 160</div>
    <div class="box capped">vwc(300), mobile 160</div>
    <div class="row">
      <div class="box pinned">left: vwe(100), mobile 20</div>
    </div>
  </main>
</template>

<style scoped>
main {
  overflow: hidden;
}

.layout {
  width: vwc(1440);
  margin-inline: auto;
  padding-block: vwc(40);
  background: #44403c;
  text-align: center;
}

h1 {
  margin: 0;
  font-size: vwc(80);
}

.box {
  height: vwc(120);
  font-size: vwc(32);
}

.scale {
  width: vw(300);
  height: vw(120);
  font-size: vw(32);
  background: #f97316;
}

.capped {
  width: vwc(300);
  background: #0284c7;
}

.row {
  position: relative;
  height: vwc(120);
}

.pinned {
  position: absolute;
  left: vwe(100);
  background: #059669;
}

@media (width < 768px) {
  .layout {
    width: vwc(375);
  }

  h1 {
    font-size: vwc(32);
  }

  .box {
    font-size: vwc(16);
  }

  .scale {
    width: vw(160);
    font-size: vw(16);
  }

  .capped {
    width: vwc(160);
  }

  .pinned {
    left: vwe(20);
  }
}
</style>
