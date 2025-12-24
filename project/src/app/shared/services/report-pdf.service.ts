import { Injectable, ComponentFactoryResolver, ApplicationRef, Injector, ComponentRef, NgZone } from '@angular/core';
import html2pdf from 'html2pdf.js';
import { ReportPdfContainerComponent } from '../../features/superadmin/report-generation/pdf-templates/report-pdf-container.component';

@Injectable({
  providedIn: 'root'
})
export class ReportPdfService {

  constructor(
    private componentFactoryResolver: ComponentFactoryResolver,
    private applicationRef: ApplicationRef,
    private injector: Injector,
    private ngZone: NgZone
  ) { }

  async generateReportPDF(reportData: any, payload: any): Promise<Blob> {
    // Validate input data
    if (!reportData) {
      throw new Error('Report data is required');
    }

    // Determine if single or multiple companies
    const isSingleCompany = (payload.companyIDs?.length === 1) || 
                           (reportData.companies?.length === 1);
    
    console.log('Generating PDF with data:', { 
      reportData, 
      payload, 
      isSingleCompany,
      companyCount: reportData.companies?.length || 0 
    });
    
    return new Promise<Blob>((resolve, reject) => {
      this.ngZone.run(async () => {
        try {
          // Create component dynamically
          const componentRef = this.createPdfComponent(reportData, payload, isSingleCompany);
          
          // Render component to hidden div
          const hostElement = await this.renderComponent(componentRef);
          
          // Give extra time for rendering and async content (like logos) to load
          await new Promise(r => setTimeout(r, 1500));
          
          // Wait for all images to load before PDF conversion
          const images = hostElement.querySelectorAll('img');
          if (images.length > 0) {
            await Promise.all(
              Array.from(images).map((img: HTMLImageElement) => {
                if (img.complete) {
                  return Promise.resolve();
                }
                return new Promise<void>((resolve, reject) => {
                  img.onload = () => resolve();
                  img.onerror = () => resolve(); // Continue even if image fails
                  // Timeout after 2 seconds
                  setTimeout(() => resolve(), 2000);
                });
              })
            );
          }
          
          // Verify content exists before converting - check for actual text content, not just HTML
          const textContent = hostElement.textContent?.trim() || '';
          const hasContent = textContent.length > 0;
          
          console.log('Content check:', {
            hasContent,
            textLength: textContent.length,
            innerHTML: hostElement.innerHTML.substring(0, 200) // First 200 chars for debugging
          });
          
          if (!hasContent) {
            console.error('Component rendered but has no content');
            console.log('Report Data:', JSON.stringify(reportData, null, 2));
            console.log('Payload:', JSON.stringify(payload, null, 2));
            console.log('Host Element HTML:', hostElement.innerHTML);
            this.destroyComponent(componentRef, hostElement);
            reject(new Error('Component rendered but has no content. Please check console for details.'));
            return;
          }
          
          // Convert to PDF using html2pdf.js
          const pdfBlob = await this.convertToPDF(hostElement);
          
          // Cleanup
          this.destroyComponent(componentRef, hostElement);
          
          resolve(pdfBlob);
        } catch (error) {
          console.error('Error in generateReportPDF:', error);
          reject(error);
        }
      });
    });
  }

  private createPdfComponent(reportData: any, payload: any, isSingleCompany: boolean): ComponentRef<ReportPdfContainerComponent> {
    const factory = this.componentFactoryResolver.resolveComponentFactory(ReportPdfContainerComponent);
    const componentRef = factory.create(this.injector);
    
    // Set inputs
    componentRef.instance.reportData = reportData;
    componentRef.instance.reportType = payload.reportType || 'CompanySummary';
    componentRef.instance.isSingleCompany = isSingleCompany;
    componentRef.instance.timeInterval = payload.timeInterval || '';
    
    return componentRef;
  }

  private async renderComponent(componentRef: ComponentRef<ReportPdfContainerComponent>): Promise<HTMLElement> {
    // Create hidden container with proper styling - use absolute positioning that html2canvas can handle
    const hostElement = document.createElement('div');
    hostElement.style.position = 'absolute';
    hostElement.style.top = '0';
    hostElement.style.left = '0';
    hostElement.style.width = '794px'; // A4 width in pixels (210mm at 96dpi)
    hostElement.style.minHeight = '1123px'; // A4 height in pixels (297mm at 96dpi)
    hostElement.style.background = '#ffffff';
    hostElement.style.padding = '0';
    hostElement.style.margin = '0';
    hostElement.style.visibility = 'hidden';
    hostElement.style.pointerEvents = 'none';
    hostElement.style.zIndex = '-9999';
    hostElement.className = 'pdf-template-container';
    
    document.body.appendChild(hostElement);
    
    // Attach Angular view
    this.applicationRef.attachView(componentRef.hostView);
    hostElement.appendChild(componentRef.location.nativeElement);
    
    // Run change detection multiple times to ensure rendering
    componentRef.changeDetectorRef.detectChanges();
    
    await new Promise(resolve => setTimeout(resolve, 100));
    componentRef.changeDetectorRef.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 100));
    componentRef.changeDetectorRef.detectChanges();
    
    // Wait for images/assets to load
    await this.waitForImages(hostElement);
    
    // Apply smart page break logic
    this.applySmartPageBreaks(hostElement);
    
    return hostElement;
  }

  /**
   * Smart page break algorithm: Adds page-break classes to elements
   * that should start on new pages, using html2pdf's pagebreak mode
   */
  private applySmartPageBreaks(container: HTMLElement): void {
    // Add page-break-before class to company sections (except first)
    const companySections = container.querySelectorAll<HTMLElement>('.company-group-section');
    companySections.forEach((section, index) => {
      if (index > 0) {
        section.classList.add('pdf-break-before', 'page-break-before');
        // Also add data attribute for html2pdf pagebreak mode
        section.setAttribute('data-page-break', 'before');
        // Add inline style as fallback
        section.style.pageBreakBefore = 'always';
        section.style.breakBefore = 'page';
      }
    });
    
    // Ensure protected sections have no-break classes
    const protectedSelectors = [
      '.statistics-container',
      '.financial-container',
      '.credits-meter-container',
      '.credit-usage-breakdown',
      '.subscription-details-container',
      '.company-details-section',
      '.statistics-section',
      '.interview-subsection'
    ];
    
    protectedSelectors.forEach(selector => {
      const elements = container.querySelectorAll<HTMLElement>(selector);
      elements.forEach(el => {
        el.classList.add('pdf-no-break', 'pdf-keep-together');
      });
    });
    
    // NEW: Prevent section breaks by forcing page break before sections that would break
    // Since html2pdf converts HTML to images, CSS page-break properties are ignored
    // We need to detect sections that would span across pages and force breaks before them
    const PAGE_HEIGHT = 1123; // A4 height at 96dpi
    const MARGINS = 20; // Top and bottom margins
    const AVAILABLE_HEIGHT = PAGE_HEIGHT - (MARGINS * 2);
    
    const sections = container.querySelectorAll<HTMLElement>(
      '.statistics-section, .interview-subsection, .credits-meter-container, .credit-usage-breakdown, .subscription-details-container, .subscription-section'
    );
    
    const containerRect = container.getBoundingClientRect();
    
    sections.forEach((section, index) => {
      const rect = section.getBoundingClientRect();
      const sectionTop = rect.top - containerRect.top;
      const sectionHeight = rect.height;
      
      // Calculate which virtual page section starts and ends on
      const startPage = Math.floor(sectionTop / AVAILABLE_HEIGHT);
      const endPage = Math.floor((sectionTop + sectionHeight) / AVAILABLE_HEIGHT);
      
      // Calculate position within current page
      const positionInPage = sectionTop % AVAILABLE_HEIGHT;
      const spaceRemaining = AVAILABLE_HEIGHT - positionInPage;
      
      // SIMPLE SHORTCUT: If section would break OR starts in last 30% of page, force break
      // This is more aggressive to prevent any breaking
      const nearPageEnd = positionInPage > 0 && (positionInPage / AVAILABLE_HEIGHT) > 0.7;
      const wouldBreak = startPage !== endPage || 
                        (positionInPage > 0 && sectionHeight > spaceRemaining) ||
                        nearPageEnd;
      
      if (wouldBreak) {
        // Check if page break spacer already exists before this section
        const existingMarker = section.previousElementSibling as HTMLElement;
        const hasSpacer = existingMarker && 
          (existingMarker.classList.contains('pdf-page-break-spacer') ||
           existingMarker.getAttribute('data-page-break') === 'before');
        
        if (!hasSpacer) {
          // SIMPLE SHORTCUT: Add a tall spacer div that physically pushes content to next page
          // Since html2pdf converts to images, we use height to force page breaks
          const spacer = document.createElement('div');
          spacer.className = 'pdf-page-break-spacer';
          spacer.setAttribute('data-page-break', 'before');
          
          // Fill remaining space on current page to force next section to new page
          if (positionInPage > 0 && positionInPage < AVAILABLE_HEIGHT) {
            // Fill remaining space + small buffer
            spacer.style.height = `${spaceRemaining + 20}px`;
          } else {
            // If at start of page or calculation failed, use full page height
            spacer.style.height = `${AVAILABLE_HEIGHT}px`;
          }
          
          spacer.style.width = '100%';
          spacer.style.display = 'block';
          spacer.style.pageBreakAfter = 'always';
          spacer.style.breakAfter = 'page';
          spacer.style.visibility = 'hidden';
          spacer.style.overflow = 'hidden';
          
          section.parentNode?.insertBefore(spacer, section);
        }
        
        // Add classes and attributes to section
        section.classList.add('pdf-break-before', 'page-break-before');
        section.setAttribute('data-page-break', 'before');
        section.style.pageBreakBefore = 'always';
        section.style.breakBefore = 'page';
      }
    });
  }

  private async convertToPDF(element: HTMLElement): Promise<Blob> {
    // Temporarily make element visible for html2canvas
    const originalVisibility = element.style.visibility;
    const originalPosition = element.style.position;
    element.style.visibility = 'visible';
    element.style.position = 'absolute';
    element.style.top = '0';
    element.style.left = '0';
    
    const options = {
      margin: [10, 10, 10, 10],
      filename: 'company-report.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { 
        scale: 2,
        useCORS: true,
        logging: false,
        letterRendering: true,
        backgroundColor: '#ffffff',
        width: element.scrollWidth || 794,
        height: element.scrollHeight || 1123,
        windowWidth: element.scrollWidth || 794,
        windowHeight: element.scrollHeight || 1123,
        // Ensure page-break CSS is applied in cloned document and re-apply smart breaks
        onclone: (clonedDoc: Document) => {
          const style = clonedDoc.createElement('style');
          style.textContent = `
            @media print {
              .pdf-no-break, .page-break-avoid { 
                page-break-inside: avoid !important; 
                break-inside: avoid !important;
                -webkit-column-break-inside: avoid !important;
              }
              .pdf-break-before, .page-break-before, .pdf-page-break-marker,
              .pdf-page-break-spacer,
              .company-group-section[data-page-break="before"],
              .company-group-section.pdf-break-before { 
                page-break-before: always !important; 
                break-before: page !important;
                -webkit-page-break-before: always !important;
                margin-top: 0 !important;
                padding-top: 0 !important;
              }
              .pdf-page-break-spacer {
                page-break-after: always !important;
                break-after: page !important;
                display: block !important;
                visibility: hidden !important;
              }
              .pdf-no-break-after { 
                page-break-after: avoid !important; 
                break-after: avoid !important;
              }
              .pdf-no-break-before { 
                page-break-before: avoid !important; 
                break-before: avoid !important;
              }
              .pdf-keep-together { 
                page-break-inside: avoid !important; 
                break-inside: avoid !important;
                page-break-after: avoid !important;
                break-after: avoid !important;
              }
              .company-group-section { 
                page-break-inside: avoid !important; 
                break-inside: avoid !important;
              }
              .statistics-container, .financial-container { 
                page-break-inside: avoid !important; 
                break-inside: avoid !important;
              }
              .statistics-section, .interview-subsection, .credits-meter-container, 
              .credit-usage-breakdown, .subscription-details-container, .subscription-section { 
                page-break-inside: avoid !important; 
                break-inside: avoid !important;
              }
              .subscription-compact-grid, .subscription-item-compact {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
              }
              .stat-card, .usage-item, .subscription-item { 
                page-break-inside: avoid !important; 
                break-inside: avoid !important;
              }
              .statistics-grid, .subscription-grid { 
                page-break-inside: avoid !important; 
                break-inside: avoid !important;
              }
              table.pdf-table tr { 
                page-break-inside: avoid !important; 
                break-inside: avoid !important;
              }
            }
          `;
          clonedDoc.head.appendChild(style);
          
          // Re-apply smart page breaks in cloned document
          const clonedContainer = clonedDoc.querySelector('.pdf-template-container') as HTMLElement;
          if (clonedContainer) {
            this.applySmartPageBreaks(clonedContainer);
          }
        }
      },
      jsPDF: { 
        unit: 'mm', 
        format: 'a4', 
        orientation: 'portrait',
        compress: true
      },
      // Use html2pdf's pagebreak mode for better control
      pagebreak: { 
        mode: ['avoid-all', 'css', 'legacy'],
        before: '.pdf-break-before, .page-break-before, .pdf-page-break-marker, .pdf-page-break-spacer, [data-page-break="before"], .company-group-section[data-page-break="before"]',
        after: '.pdf-break-after, .page-break-after',
        avoid: ['.pdf-no-break', '.pdf-keep-together', 
                '.statistics-container', '.financial-container', 
                '.credits-meter-container', '.credit-usage-breakdown', 
                '.subscription-details-container', '.subscription-section',
                '.subscription-compact-grid', '.subscription-item-compact',
                '.company-name-header', '.company-details-section', 
                '.statistics-section', '.interview-subsection']
      }
    };
    
    try {
      // Add timeout for large PDFs (5 minutes)
      const pdfBlob = await Promise.race([
        html2pdf().set(options).from(element).outputPdf('blob'),
        new Promise<Blob>((_, reject) => 
          setTimeout(() => reject(new Error('PDF generation timeout: Content too large or processing took too long')), 300000)
        )
      ]);
      
      // Restore original styles
      element.style.visibility = originalVisibility;
      element.style.position = originalPosition;
      
      return pdfBlob as Blob;
    } catch (error) {
      // Restore original styles on error
      element.style.visibility = originalVisibility;
      element.style.position = originalPosition;
      console.error('Error converting to PDF:', error);
      throw error;
    }
  }

  private waitForImages(element: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      const images = element.querySelectorAll('img');
      let loadedCount = 0;
      const totalImages = images.length;
      
      if (totalImages === 0) {
        resolve();
        return;
      }
      
      const timeout = setTimeout(() => {
        resolve(); // Resolve even if some images fail to load
      }, 5000);

      images.forEach((img: HTMLImageElement) => {
        if (img.complete) {
          loadedCount++;
          if (loadedCount === totalImages) {
            clearTimeout(timeout);
            resolve();
          }
        } else {
          const onLoad = () => {
            loadedCount++;
            if (loadedCount === totalImages) {
              clearTimeout(timeout);
              resolve();
            }
          };
          img.onload = onLoad;
          img.onerror = onLoad; // Count errors as loaded to avoid hanging
        }
      });
    });
  }

  private destroyComponent(componentRef: ComponentRef<any>, hostElement: HTMLElement): void {
    try {
      this.applicationRef.detachView(componentRef.hostView);
      componentRef.destroy();
      if (hostElement.parentNode) {
        hostElement.parentNode.removeChild(hostElement);
      }
    } catch (error) {
      console.error('Error destroying component:', error);
    }
  }
}
