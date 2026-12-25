/* What each part of the 3D chip is, shown when it is pointed at (or tapped).
   name, full form, what it does in plain words, and where it appears in the projects
   on this site ("" when there is nothing to claim). Keys match pick() in chip-scene.js. */
export const PARTS = {
  "RTL CORE": ["RTL CORE", "Register Transfer Level", "The main logic, written in Verilog: what every register does on each clock tick.", "Nine Verilog modules run my SD card controller, with no processor."],
  SPI: ["SPI", "Serial Peripheral Interface", "A four-wire protocol for talking to peripherals such as SD cards and sensors.", "My SPI engine reads and writes an SDXC card at 12.5 MHz."],
  FIFO: ["FIFO", "First In, First Out", "A queue in hardware: data leaves in the order it arrived.", "An 18-bit × 1025 FIFO links my camera pipeline to USB."],
  CDC: ["CDC", "Clock Domain Crossing", "Passes data safely between two clocks that are not in step.", "My camera pipeline has exactly one crossing, by design."],
  DSP: ["DSP", "Digital Signal Processing", "Multiplies and adds numbers in hardware, on every clock tick.", "Fixed-point maths converts colour in my camera pipeline."],
  BRAM: ["BRAM", "Block Random-Access Memory", "Ready-made memory blocks inside an FPGA.", "Three BRAM line buffers feed my camera's demosaic stage."],
  SRAM: ["SRAM", "Static Random-Access Memory", "Fast on-chip memory that keeps its data for as long as it has power.", ""],
  PLL: ["PLL", "Phase-Locked Loop", "Makes a steady clock at the speed the chip needs, from a slower reference.", ""],
  PADS: ["I/O PADS", "Input / Output Pads", "The metal contacts where signals and power enter and leave the chip.", ""],
  CELLS: ["STANDARD CELLS", "Logic Gates and Flip-Flops", "Small ready-made gates, placed in rows to build the logic.", "I placed and routed a 90 nm network-on-chip in Innovus."],
  TREE: ["CLOCK TREE", "Clock Tree Synthesis (CTS)", "Branches that bring each clock edge to every flip-flop at almost the same moment.", "My 90 nm network-on-chip closed timing at 2.55 ns."],
  M1: ["METAL 1", "First Routing Layer", "The lowest wires, joining cells that sit close together.", "My 90 nm design was routed on nine metal layers."],
  M2: ["METAL 2", "Second Routing Layer", "Runs at right angles to Metal 1, so wires can cross without touching.", "My 90 nm design was routed on nine metal layers."],
  M3: ["METAL 3", "Third Routing Layer", "Longer, wider wires that link one block to another.", "My 90 nm design was routed on nine metal layers."],
  M4: ["METAL 4", "Top Routing Layer", "The widest wires. Top metal usually carries power and long connections.", "My 90 nm design was routed on nine metal layers."],
};
