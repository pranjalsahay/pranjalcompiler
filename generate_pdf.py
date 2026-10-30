"""
Generate a professional technical PDF documenting the Spill-ML system:
Working Principles, Mathematical Formulations, Architecture, and Definitions of Terms.
"""

import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.pdfgen import canvas

PDF_PATH = r"c:\Users\suraj\pranjal\Spill_ML_Documentation_and_Definitions.pdf"

class NumberedCanvas(canvas.Canvas):
    """Adds running headers and footers with page numbers."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_header_footer(num_pages)
            super().showPage()
        super().save()

    def draw_header_footer(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 9)
        self.setFillColor(colors.HexColor("#64748b"))

        # Don't draw header on page 1
        if self._pageNumber > 1:
            self.drawString(54, 750, "Spill-ML — Technical Architecture & Terminology Handbook")
            self.setStrokeColor(colors.HexColor("#e2e8f0"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)

        # Footer on all pages
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 40, page_str)
        self.drawString(54, 40, "LLVM Register Allocation & Machine Learning Spill Predictor")
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.5)
        self.line(54, 52, 558, 52)
        self.restoreState()


def build_pdf():
    doc = SimpleDocTemplate(
        PDF_PATH,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54,
    )

    styles = getSampleStyleSheet()

    # Custom typography
    c_primary = colors.HexColor("#1e1b4b")   # indigo-950
    c_accent = colors.HexColor("#4f46e5")    # indigo-600
    c_secondary = colors.HexColor("#0f766e") # teal-700
    c_dark = colors.HexColor("#1e293b")      # slate-800
    c_muted = colors.HexColor("#475569")     # slate-600

    title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=26,
        leading=32,
        textColor=c_primary,
        spaceAfter=8,
    )
    subtitle_style = ParagraphStyle(
        "CoverSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=13,
        leading=18,
        textColor=c_accent,
        spaceAfter=15,
    )
    h1_style = ParagraphStyle(
        "Heading1_Custom",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=17,
        leading=22,
        textColor=c_primary,
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True,
    )
    h2_style = ParagraphStyle(
        "Heading2_Custom",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=16,
        textColor=c_accent,
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True,
    )
    body_style = ParagraphStyle(
        "Body_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=14,
        textColor=c_dark,
        spaceAfter=6,
    )
    bullet_style = ParagraphStyle(
        "Bullet_Custom",
        parent=body_style,
        leftIndent=15,
        firstLineIndent=-10,
        spaceAfter=4,
    )
    table_cell_style = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=11.5,
        textColor=c_dark,
    )
    table_cell_bold = ParagraphStyle(
        "TableCellBold",
        parent=table_cell_style,
        fontName="Helvetica-Bold",
        textColor=c_primary,
    )
    table_head_style = ParagraphStyle(
        "TableHead",
        parent=table_cell_style,
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=12,
        textColor=colors.white,
    )
    callout_style = ParagraphStyle(
        "Callout",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=9,
        leading=13,
        textColor=c_secondary,
    )

    story = []

    # ---------------------------------------------------------
    # COVER / HEADER
    # ---------------------------------------------------------
    story.append(Paragraph("Spill-ML: LLVM Register Allocation", title_style))
    story.append(Paragraph("Machine Learning Guided Spill Predictor — Working Principles & Definitions", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=c_accent, spaceBefore=4, spaceAfter=14))

    meta_text = (
        "<b>Project:</b> pranjal/spill-ml &nbsp;&nbsp;|&nbsp;&nbsp; "
        "<b>Stack:</b> React + Tailwind CSS + FastAPI + scikit-learn &nbsp;&nbsp;|&nbsp;&nbsp; "
        "<b>Target:</b> LLVM Greedy RegAlloc"
    )
    story.append(Paragraph(meta_text, callout_style))
    story.append(Spacer(1, 10))

    # ---------------------------------------------------------
    # SECTION 1: WHAT IS THE PROBLEM?
    # ---------------------------------------------------------
    story.append(Paragraph("1. Executive Summary & Problem Formulation", h1_style))
    story.append(Paragraph(
        "Modern computer architectures have a very small pool of high-speed hardware storage locations called <b>physical registers</b> "
        "(for example, standard x86-64 processors expose only 16 general-purpose 64-bit registers: %rax, %rbx, %rcx, etc.). "
        "During program compilation, the intermediate representation (LLVM IR) assumes an infinite number of <b>virtual registers</b> "
        "(vregs). The compiler's <b>Register Allocator</b> must map hundreds or thousands of virtual registers onto those few physical registers.",
        body_style
    ))
    story.append(Paragraph(
        "When too many variables overlap in their lifetimes (high register pressure) and all physical registers are occupied, "
        "the compiler must choose one or more variables to <b>SPILL</b> onto the stack (RAM memory). "
        "Spilling forces the CPU to execute memory load and store instructions, creating costly memory latency that can slow down programs by 2× to 10×.",
        body_style
    ))
    story.append(Paragraph(
        "<b>The Flaw in Traditional Heuristics:</b> LLVM's greedy register allocator chooses which interval to spill using a static "
        "hand-engineered formula called <i>Spill Weight</i> (roughly loop-weighted execution count divided by live range size). "
        "This formula lacks global situational awareness and frequently makes poor choices. <b>Spill-ML</b> replaces this guesswork with a "
        "trained Machine Learning model that predicts with <b>ROC-AUC 0.993</b> and <b>PR-AUC 0.943</b> whether an interval will spill, "
        "delivering an <b>8.0× improvement</b> over the weight-only baseline.",
        body_style
    ))

    story.append(Spacer(1, 6))

    # ---------------------------------------------------------
    # SECTION 2: HOW THE SYSTEM WORKS (THE 5-STEP PIPELINE)
    # ---------------------------------------------------------
    story.append(Paragraph("2. How the System Works (End-to-End Architecture)", h1_style))
    story.append(Paragraph(
        "The system operates across three interconnected layers: the offline compiler data extractor, the FastAPI ML prediction service, "
        "and the modern React interactive UI.",
        body_style
    ))

    pipeline_steps = [
        ("Step 1: Compiler Instrumentation", 
         "A patch was applied to LLVM's greedy register allocator (`RAGreedy.cpp`). When LLVM compiles C/C++ programs, it emits a telemetry line "
         "(`SPILLDATA,F,...` and `SPILLDATA,S,...`) whenever an interval is evaluated or spilled. This produced a dataset of 18,628 intervals across 80 programs."),
        ("Step 2: Grouped Feature Engineering", 
         "Non-linear features are computed: log10 transformations on weight and size, loop fractions, call-crossing flags, and register availability ratios. "
         "All program evaluations use <b>GroupKFold cross-validation</b> grouped by program name to ensure the model never cheats by memorizing the same program."),
        ("Step 3: Dual Evaluation Gating (Hard vs Non-Hard)", 
         "The pipeline identifies <i>Hard Intervals</i> (instances where <code>free_regs == 0</code> at decision time). All 356 spills in PolyBench had zero free registers. "
         "Non-hard intervals can be quickly gated with 0 spill probability, while hard intervals receive deep ML classification."),
        ("Step 4: FastAPI REST Layer", 
         "FastAPI loads the pre-trained Random Forest model into memory at startup (< 2s boot). It exposes endpoints for real-time single-interval inference, "
         "dataset browsing, cross-validation model comparisons, and threshold curves."),
        ("Step 5: React + Tailwind Frontend", 
         "A responsive single-page application built with React, Vite, and Tailwind CSS renders real-time metric cards, interactive Recharts visualizations, "
         "feature importance toggles, and live prediction sliders with instant confidence gauges."),
    ]

    for title, desc in pipeline_steps:
        story.append(Paragraph(f"• <b>{title}:</b> {desc}", bullet_style))

    story.append(Spacer(1, 10))

    # ---------------------------------------------------------
    # SECTION 3: COMPREHENSIVE DEFINITIONS OF TERMS
    # ---------------------------------------------------------
    story.append(Paragraph("3. Comprehensive Dictionary of Technical Terms", h1_style))
    story.append(Paragraph(
        "Below is the exact definition, physical meaning, and mathematical representation for every feature and concept used in Spill-ML.",
        body_style
    ))

    terms_data = [
        [
            Paragraph("Term / Feature", table_head_style),
            Paragraph("Type / Unit", table_head_style),
            Paragraph("Definition & Role in Spill-ML", table_head_style),
        ],
        [
            Paragraph("Live Interval (Range)", table_cell_bold),
            Paragraph("Instruction Span", table_cell_style),
            Paragraph("The lifetime span of a variable from its first definition (write) to its last use (read). Represents the time window where a register must be held.", table_cell_style),
        ],
        [
            Paragraph("Spill", table_cell_bold),
            Paragraph("Binary (0 or 1)", table_cell_style),
            Paragraph("The action of evicting a virtual register from hardware registers onto stack memory. Target label: <code>spilled = 1</code>, else <code>0</code>.", table_cell_style),
        ],
        [
            Paragraph("weight (Spill Weight)", table_cell_bold),
            Paragraph("Float", table_cell_style),
            Paragraph("LLVM's heuristic score of how painful it would be to spill this interval. Estimated memory overhead: <code>sum(10^loop_depth) / size</code>.", table_cell_style),
        ],
        [
            Paragraph("log_weight", table_cell_bold),
            Paragraph("Float (Derived)", table_cell_style),
            Paragraph("<code>log10(max(weight, 1e-12))</code>. Compresses weights that span 10^-12 to 10^+6 into a smooth linear distribution for tree splits.", table_cell_style),
        ],
        [
            Paragraph("live_size", table_cell_bold),
            Paragraph("Integer (Slots)", table_cell_style),
            Paragraph("The total length of the live interval in LLVM SlotIndex instructions. Long intervals interfere with more variables, increasing spill risk.", table_cell_style),
        ],
        [
            Paragraph("log_size", table_cell_bold),
            Paragraph("Float (Derived)", table_cell_style),
            Paragraph("<code>log10(max(live_size, 1))</code>. Logarithmic representation of interval size to handle small scalar variables vs large matrix buffers.", table_cell_style),
        ],
        [
            Paragraph("segments", table_cell_bold),
            Paragraph("Integer count", table_cell_style),
            Paragraph("Number of disjoint live segments within the interval. Indicates whether the variable has gaps where it is not active (e.g. across basic blocks).", table_cell_style),
        ],
        [
            Paragraph("uses & defs", table_cell_bold),
            Paragraph("Integers", table_cell_style),
            Paragraph("<code>uses</code>: count of machine instructions that read this variable. <code>defs</code>: count of instructions that write/assign to this variable.", table_cell_style),
        ],
        [
            Paragraph("max_depth", table_cell_bold),
            Paragraph("Integer (Depth)", table_cell_style),
            Paragraph("Maximum loop nesting depth where the interval is referenced. Depth 0 = top-level code; Depth 3 = triple-nested loop (e.g. matrix multiplication).", table_cell_style),
        ],
        [
            Paragraph("loop_refs", table_cell_bold),
            Paragraph("Integer count", table_cell_style),
            Paragraph("Total number of memory reads or writes for this interval that occur strictly inside loop bodies.", table_cell_style),
        ],
        [
            Paragraph("loop_frac", table_cell_bold),
            Paragraph("Ratio [0.0 - 1.0]", table_cell_style),
            Paragraph("<code>loop_refs / (uses + defs)</code>. The proportion of variable accesses inside loops. Values near 1.0 mean this variable is a hot loop counter/accumulator.", table_cell_style),
        ],
        [
            Paragraph("crosses_mask (Crosses Call)", table_cell_bold),
            Paragraph("Binary (0 or 1)", table_cell_style),
            Paragraph("Whether the live interval spans across a subroutine/function call instruction. If 1, caller-saved registers must be saved or spilled across the call.", table_cell_style),
        ],
        [
            Paragraph("free_regs", table_cell_bold),
            Paragraph("Integer count", table_cell_style),
            Paragraph("The number of physical registers in this register class currently unoccupied and immediately available for assignment.", table_cell_style),
        ],
        [
            Paragraph("total_regs", table_cell_bold),
            Paragraph("Integer count", table_cell_style),
            Paragraph("Total physical registers in the target architecture for this class (e.g. 15 or 16 for GR64 in x86-64).", table_cell_style),
        ],
        [
            Paragraph("free_frac", table_cell_bold),
            Paragraph("Ratio [0.0 - 1.0]", table_cell_style),
            Paragraph("<code>free_regs / total_regs</code>. Register availability pressure. <b>The single most powerful predictor in the entire model</b> (51.5% permutation importance drop).", table_cell_style),
        ],
        [
            Paragraph("Hard Interval", table_cell_bold),
            Paragraph("Boolean state", table_cell_style),
            Paragraph("An interval examined when <code>free_regs == 0</code> (no register is free). In benchmark datasets, 100% of final spills were hard intervals.", table_cell_style),
        ],
        [
            Paragraph("reg_class (Register Class)", table_cell_bold),
            Paragraph("Categorical", table_cell_style),
            Paragraph("Hardware register bank: GR64 (64-bit int), GR32 (32-bit int), VR128 (128-bit SIMD/vector), FR64 (64-bit float). One-hot encoded into the model.", table_cell_style),
        ],
    ]

    t = Table(terms_data, colWidths=[130, 90, 284])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), c_primary),
        ("ALIGN", (0, 0), (-1, -1), "LEFT"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    story.append(t)

    story.append(Spacer(1, 12))

    # ---------------------------------------------------------
    # SECTION 4: ML EVALUATION METRICS DEFINED
    # ---------------------------------------------------------
    story.append(Paragraph("4. Evaluation Metrics & ML Terminology", h1_style))

    eval_data = [
        [
            Paragraph("Metric / Method", table_head_style),
            Paragraph("Baseline (Weight)", table_head_style),
            Paragraph("Random Forest (ML)", table_head_style),
            Paragraph("Explanation & Significance", table_head_style),
        ],
        [
            Paragraph("ROC-AUC", table_cell_bold),
            Paragraph("0.830", table_cell_style),
            Paragraph("<b>0.993</b>", table_cell_style),
            Paragraph("Area under Receiver Operating Characteristic curve. Measures ability to rank a random spilled interval higher than a non-spilled one.", table_cell_style),
        ],
        [
            Paragraph("PR-AUC", table_cell_bold),
            Paragraph("0.302", table_cell_style),
            Paragraph("<b>0.943</b>", table_cell_style),
            Paragraph("Precision-Recall AUC. Critical for imbalanced datasets (spill rate is only ~5.2% - 9.2%). Random guess is ~0.092. RF achieves <b>3.1× to 8.0× improvement</b>.", table_cell_style),
        ],
        [
            Paragraph("F1-Score @ 0.5", table_cell_bold),
            Paragraph("0.278", table_cell_style),
            Paragraph("<b>0.850</b>", table_cell_style),
            Paragraph("Harmonic mean of Precision (77.2%) and Recall (94.4%). Model correctly catches 94.4% of all spills while maintaining high accuracy.", table_cell_style),
        ],
        [
            Paragraph("Permutation Importance", table_cell_bold),
            Paragraph("N/A", table_cell_style),
            Paragraph("free_frac (0.515)<br/>uses (0.113)<br/>weight (0.105)", table_cell_style),
            Paragraph("Measures drop in PR-AUC when a feature's values are randomly shuffled. Shuffling free_frac drops PR-AUC by > 0.51, proving it is the linchpin feature.", table_cell_style),
        ],
        [
            Paragraph("Leave-One-Project-Out", table_cell_bold),
            Paragraph("0.62 - 0.72", table_cell_style),
            Paragraph("<b>0.77 - 0.89</b>", table_cell_style),
            Paragraph("Trained on PolyBench + zlib, tested on Lua (and vice-versa). Proves the model generalizes to completely unseen codebases without overfitting.", table_cell_style),
        ],
    ]

    t2 = Table(eval_data, colWidths=[120, 80, 100, 204])
    t2.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), c_accent),
        ("ALIGN", (0, 0), (-1, -1), "LEFT"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    story.append(t2)

    story.append(Spacer(1, 10))

    # ---------------------------------------------------------
    # SECTION 5: HOW THE FULL-STACK APPLICATION LINKS TOGETHER
    # ---------------------------------------------------------
    story.append(Paragraph("5. Full-Stack Implementation Summary", h1_style))
    story.append(Paragraph(
        "<b>1. FastAPI Backend:</b> Written in Python (`backend/main.py`), running on port 8000. It reads `dataset2_dedup.csv`, "
        "builds feature vectors, trains a `RandomForestClassifier` with balanced class weights, and serves 8 REST API routes. "
        "It includes robust Pydantic data schemas and cross-origin resource sharing (CORS).",
        body_style
    ))
    story.append(Paragraph(
        "<b>2. React + Tailwind Frontend:</b> Built with Vite, Lucide icons, and Recharts in `frontend/src/`. "
        "It provides a responsive navigation sidebar with 6 distinct views: Dashboard, Model Comparison, Feature Importance, "
        "Threshold Tuning, Dataset Browser, and Interactive Predictor.",
        body_style
    ))
    story.append(Paragraph(
        "<b>3. Vite Reverse Proxy:</b> In `frontend/vite.config.js`, all `/api/*` HTTP calls are routed directly to `127.0.0.1:8000`, "
        "ensuring seamless network communication without CORS errors or IPv6 resolution failures.",
        body_style
    ))
    story.append(Paragraph(
        "<b>4. Launch Automation:</b> A single batch file (`start.bat`) starts both the FastAPI Python virtual environment and the Vite development server "
        "with one double-click on Windows.",
        body_style
    ))

    # Build document
    doc.build(story, canvasmaker=NumberedCanvas)
    print("PDF generated successfully at:", PDF_PATH)

if __name__ == "__main__":
    build_pdf()
