/* Per-page <head> metadata for the prerendered project pages.
   Every fact below is taken from the case-study text in App.jsx. No dates are
   given on purpose (datePublished / dateModified are omitted until confirmed). */
export const SITE = "https://yashrajojha07.github.io";

export const PAGE_META = {
  "camera-pipeline": {
    name: "FPGA Real-Time Imaging Pipeline",
    description:
      "Verilog FPGA video pipeline on Artix-7: raw 12-bit Bayer to 1284x968 UVC video over USB 3.0, one clock-domain crossing, 5 hardware bugs closed.",
    about: ["FPGA", "Verilog", "Clock Domain Crossing", "Bilinear demosaic", "UVC video"],
  },
  "sd-controller": {
    name: "Bare-Metal SDXC Controller in Verilog",
    description:
      "A pure-Verilog microSD controller in SPI mode with no CPU: 512-byte write and readback verified byte-for-byte on hardware, 6 bugs root-caused.",
    about: ["SDXC", "SPI", "Verilog", "FSM design", "FPGA"],
  },
  "asic-flow": {
    name: "2x2 Network-on-Chip, RTL to GDSII",
    description:
      "A 2x2 Network-on-Chip taken from RTL to GDSII at 90 nm on the Cadence flow: 2.55 ns timing closure, WNS +814 ps, 1649 cells, clean signoff.",
    about: ["RTL-to-GDSII", "Network-on-Chip", "Cadence Genus", "Cadence Innovus", "Cadence Tempus"],
  },
  "noc-simulator": {
    name: "3x3 Cycle-Accurate NoC Router Simulator",
    description:
      "A Python cycle-accurate simulator of a 3x3 Network-on-Chip mesh: input buffers, switch allocation, crossbar and XY/YX routing, with process-variation mode.",
    about: ["Network-on-Chip", "Python", "XY/YX routing", "Process variation"],
  },
  "derma-ai": {
    name: "Derma AI, 10-Class Skin-Condition Classifier",
    description:
      "10-class skin-condition classifier from a machine-learning course: classical ML vs transfer learning. ResNet-50 best at 68.38% validation accuracy.",
    about: ["Machine learning", "Transfer learning", "ResNet-50", "Medical imaging"],
  },
};
