import { jsPDF } from 'jspdf';

/**
 * Generates and downloads a clean, professional PDF driver manifest.
 * Includes rider-wise stop sequence, arrival times, service windows, lateness status, and cost totals.
 * Works 100% offline client-side.
 */
export function downloadDriverManifestPDF({
  strategyData,
  scenarioName = 'Current Scenario',
  config = {}
}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = margin;

  const routes = strategyData?.routes || [];
  const metrics = strategyData?.metrics || {};
  const strategyTitle = strategyData?.strategyName || 'Optimal Route Plan';

  // 1. Header Title & Branding
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30, 30, 30);
  doc.text('DISPATCHPRO', margin, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(198, 83, 50); // Theme accent color #C65332
  doc.text('DRIVER DISPATCH MANIFEST', margin + 48, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 100);
  const nowStr = new Date().toLocaleString('en-IN');
  doc.text(`Scenario: ${scenarioName}   |   Strategy: ${strategyTitle}   |   Generated: ${nowStr}`, margin, y);

  y += 4;
  doc.setDrawColor(210, 210, 205);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  // 2. Key Metrics Summary Banner
  const fuelCost = config.fuelCost ?? 10;
  const fixedCost = config.fixedCost ?? 50;
  const totalCost = (metrics.totalDistance || 0) * fuelCost + routes.length * fixedCost;

  doc.setFillColor(246, 244, 238);
  doc.rect(margin, y, pageWidth - 2 * margin, 11, 'F');
  doc.setDrawColor(220, 218, 210);
  doc.rect(margin, y, pageWidth - 2 * margin, 11, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(40, 40, 40);

  const colW = (pageWidth - 2 * margin) / 4;
  doc.text(`PACKAGE COVERAGE: ${metrics.totalAssignedPackages || 0} / ${metrics.totalDemandPackages || 0} pkgs`, margin + 3, y + 6.5);
  doc.text(`TOTAL DISTANCE: ${metrics.totalDistance || 0} units`, margin + colW + 3, y + 6.5);
  doc.text(`TIME VIOLATIONS: ${metrics.totalLateStops || 0} late`, margin + 2 * colW + 3, y + 6.5);
  doc.text(`EST. FLEET COST: INR ${totalCost.toLocaleString('en-IN')}`, margin + 3 * colW + 3, y + 6.5);

  y += 16;

  // 3. Rider Routes
  routes.forEach((route, rIdx) => {
    // Check page space
    if (y > pageHeight - 55) {
      doc.addPage();
      y = margin;
    }

    const riderCost = (route.totalDistance || 0) * fuelCost + fixedCost;

    // Rider Bar
    doc.setFillColor(235, 237, 240);
    doc.rect(margin, y, pageWidth - 2 * margin, 7.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(24, 25, 22);
    doc.text(`RIDER ${rIdx + 1} ITINERARY`, margin + 3, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    const infoText = `Departs: ${route.departureTime} -> Returns: ${route.returnTimeFormatted}  |  Load: ${route.totalPackages}/${route.capacity} pkgs  |  Dist: ${route.totalDistance}u  |  Cost: INR ${riderCost}`;
    doc.text(infoText, pageWidth - margin - 3, y + 5, { align: 'right' });

    y += 9.5;

    // Table Header
    doc.setFillColor(242, 243, 245);
    doc.rect(margin, y, pageWidth - 2 * margin, 5.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(70, 70, 70);

    const headers = [
      { text: '#', x: margin + 3 },
      { text: 'STOP ID', x: margin + 12 },
      { text: 'COORDS', x: margin + 32 },
      { text: 'PKGS', x: margin + 52 },
      { text: 'WINDOW', x: margin + 66 },
      { text: 'ARRIVAL', x: margin + 92 },
      { text: 'SERVICE', x: margin + 114 },
      { text: 'STATUS', x: margin + 146 }
    ];

    headers.forEach(h => doc.text(h.text, h.x, y + 3.8));
    y += 5.5;

    // Rows
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);

    // Initial Departure Row
    doc.setTextColor(90, 90, 90);
    doc.text('0', margin + 3, y + 3.8);
    doc.text('DEPOT', margin + 12, y + 3.8);
    doc.text('(0, 0)', margin + 32, y + 3.8);
    doc.text('-', margin + 52, y + 3.8);
    doc.text('-', margin + 66, y + 3.8);
    doc.text(route.departureTime, margin + 92, y + 3.8);
    doc.text('Departure', margin + 114, y + 3.8);
    doc.text('DEPART', margin + 146, y + 3.8);
    y += 5;

    // Legs
    route.legs.forEach(leg => {
      if (y > pageHeight - 18) {
        doc.addPage();
        y = margin;
      }

      const isLate = leg.status === 'LATE';
      if (isLate) {
        doc.setTextColor(190, 40, 40);
      } else {
        doc.setTextColor(30, 30, 30);
      }

      doc.text(String(leg.stepIndex), margin + 3, y + 3.8);
      doc.setFont('helvetica', 'bold');
      doc.text(leg.stop_id, margin + 12, y + 3.8);
      doc.setFont('helvetica', 'normal');
      doc.text(`(${leg.to.x}, ${leg.to.y})`, margin + 32, y + 3.8);
      doc.text(`${leg.stop.packages}`, margin + 52, y + 3.8);
      doc.text(`${leg.windowStart}-${leg.windowEnd}`, margin + 66, y + 3.8);
      doc.text(leg.rawArrivalTimeFormatted, margin + 92, y + 3.8);
      doc.text(`${leg.serviceStartTimeFormatted}-${leg.serviceEndTimeFormatted}`, margin + 114, y + 3.8);

      const statusText = isLate ? `LATE (+${Math.round(leg.minutesLate)}m)` : 'ON TIME';
      doc.text(statusText, margin + 146, y + 3.8);

      y += 5;
    });

    // Return to Depot Row
    if (y > pageHeight - 18) {
      doc.addPage();
      y = margin;
    }
    doc.setTextColor(90, 90, 90);
    doc.text(String(route.legs.length + 1), margin + 3, y + 3.8);
    doc.text('DEPOT', margin + 12, y + 3.8);
    doc.text('(0, 0)', margin + 32, y + 3.8);
    doc.text('-', margin + 52, y + 3.8);
    doc.text('-', margin + 66, y + 3.8);
    doc.text(route.returnTimeFormatted, margin + 92, y + 3.8);
    doc.text('Closed Return', margin + 114, y + 3.8);
    doc.text('CLOSED', margin + 146, y + 3.8);

    y += 9;
  });

  // Footer on each page
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(140, 140, 140);
    doc.text(
      `DispatchPro • Sobhasaria Hackfest 2026 (Challenge H04)   |   Page ${i} of ${pageCount}   |   Offline Verification Document`,
      pageWidth / 2,
      pageHeight - 7,
      { align: 'center' }
    );
  }

  const safeStrategy = strategyTitle.toLowerCase().replace(/[^a-z0-9]/g, '_');
  doc.save(`dispatch_manifest_${safeStrategy}_${Date.now()}.pdf`);
}
