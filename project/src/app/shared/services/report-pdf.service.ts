import { Injectable, ComponentFactoryResolver, ApplicationRef, Injector, ComponentRef, NgZone, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, DOCUMENT } from '@angular/common';
// html2pdf is dynamically imported to avoid SSR issues
import { ReportPdfContainerComponent } from '../../features/superadmin/report-generation/pdf-templates/report-pdf-container.component';

@Injectable({
  providedIn: 'root'
})
export class ReportPdfService {

  constructor(
    private componentFactoryResolver: ComponentFactoryResolver,
    private applicationRef: ApplicationRef,
    private injector: Injector,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document
  ) { }

  async generateReportPDF(reportData: any, payload: any): Promise<Blob> {
    // PDF generation requires browser environment
    if (!isPlatformBrowser(this.platformId)) {
      throw new Error('PDF generation is only supported in browser environment');
    }
    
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
          // For large datasets, increase wait time significantly
          const companyCount = reportData?.companies?.length || 0;
          let waitTime = 1500; // Default 1.5 seconds
          if (companyCount > 50) {
            waitTime = 5000; // 5 seconds for very large datasets (50+ companies)
          } else if (companyCount > 20) {
            waitTime = 3000; // 3 seconds for large datasets (20-50 companies)
          }
          await new Promise(r => setTimeout(r, waitTime));
          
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
          
          // For large datasets, do multiple content checks with progressive wait times
          let textContent = hostElement.textContent?.trim() || '';
          let hasContent = textContent.length > 0;
          // Check for both single and multiple company elements
          let companyElementsCount = hostElement.querySelectorAll('.company-group-section, .company-name-title, .pdf-profile-summary-card, .statistics-container, .financial-container').length;
          
          // For very large datasets, wait longer and check multiple times
          if (companyCount > 50) {
            console.log(`Large dataset detected (${companyCount} companies). Performing extended render check...`);
            
            // Progressive wait: check every 2 seconds up to 15 seconds total
            for (let attempt = 0; attempt < 8 && !hasContent; attempt++) {
              await new Promise(r => setTimeout(r, 2000));
              componentRef.changeDetectorRef.detectChanges();
              textContent = hostElement.textContent?.trim() || '';
              companyElementsCount = hostElement.querySelectorAll('.company-group-section, .company-name-title, .pdf-profile-summary-card, .statistics-container, .financial-container').length;
              const minContentLength = isSingleCompany ? 50 : 100;
              hasContent = textContent.length > minContentLength && companyElementsCount > 0; // Need substantial content
              
              console.log(`Render check attempt ${attempt + 1}/8: textLength=${textContent.length}, companyElements=${companyElementsCount}, hasContent=${hasContent}`);
              
              if (hasContent) break;
            }
          } else if (companyCount > 20) {
            // Medium datasets: retry a few times
            if (!hasContent) {
              console.warn('Initial content check failed for medium dataset, retrying...');
              for (let attempt = 0; attempt < 3; attempt++) {
                await new Promise(r => setTimeout(r, 2000));
                componentRef.changeDetectorRef.detectChanges();
                textContent = hostElement.textContent?.trim() || '';
                companyElementsCount = hostElement.querySelectorAll('.company-group-section, .company-name-title, .pdf-profile-summary-card, .statistics-container, .financial-container').length;
                const minContentLength = isSingleCompany ? 50 : 100;
                hasContent = textContent.length > minContentLength && companyElementsCount > 0;
                
                if (hasContent) break;
              }
            }
          }
          
          // Final content verification - check for actual company data, not just layout
          // For single company: check for profile card or statistics/financial sections
          // For multiple companies: check for company-group-section or company-name-title
          companyElementsCount = hostElement.querySelectorAll('.company-group-section, .company-name-title, .pdf-profile-summary-card, .statistics-container, .financial-container').length;
          const hasCompanyData = companyElementsCount > 0;
          // For single company, allow less content (50 chars), for multiple companies need more (100 chars)
          const minContentLength = isSingleCompany ? 50 : 100;
          const hasSubstantialContent = textContent.length > minContentLength;
          
          console.log('Final content verification:', {
            textLength: textContent.length,
            companyElementsFound: companyElementsCount,
            expectedCompanies: companyCount,
            isSingleCompany,
            hasCompanyData,
            hasSubstantialContent,
            minContentLength,
            sampleText: textContent.substring(0, 300)
          });
          
          if (!hasCompanyData || !hasSubstantialContent) {
            console.error('Component rendered but has insufficient content');
            console.error('Expected companies:', companyCount, 'Found company elements:', companyElementsCount, 'isSingleCompany:', isSingleCompany);
            console.error('Text content length:', textContent.length, 'Required minimum:', minContentLength);
            console.error('Sample HTML structure:', hostElement.innerHTML.substring(0, 1000));
            console.error('Report Data Summary:', {
              companiesCount: reportData?.companies?.length || 0,
              statisticsCount: reportData?.companyStatistics?.length || 0,
              financialsCount: reportData?.companyFinancials?.length || 0
            });
            this.destroyComponent(componentRef, hostElement);
            reject(new Error(`Component rendered but has insufficient content. Expected ${companyCount} companies, found ${companyElementsCount} company elements, text length: ${textContent.length} (minimum: ${minContentLength})`));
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
    // Only execute in browser - PDF generation requires DOM
    if (!isPlatformBrowser(this.platformId)) {
      throw new Error('PDF generation is only supported in browser environment');
    }
    
    // Create hidden container with proper styling - use absolute positioning that html2canvas can handle
    const hostElement = this.document.createElement('div');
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
    
    this.document.body.appendChild(hostElement);
    
    // Attach Angular view
    this.applicationRef.attachView(componentRef.hostView);
    hostElement.appendChild(componentRef.location.nativeElement);
    
    // Run change detection multiple times to ensure rendering
    componentRef.changeDetectorRef.detectChanges();
    
    await new Promise(resolve => setTimeout(resolve, 100));
    componentRef.changeDetectorRef.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 100));
    componentRef.changeDetectorRef.detectChanges();
    
    // Additional change detection cycles for large datasets
    const companyCount = componentRef.instance.reportData?.companies?.length || 0;
    if (companyCount > 20) {
      await new Promise(resolve => setTimeout(resolve, 200));
      componentRef.changeDetectorRef.detectChanges();
      await new Promise(resolve => setTimeout(resolve, 200));
      componentRef.changeDetectorRef.detectChanges();
      await new Promise(resolve => setTimeout(resolve, 200));
      componentRef.changeDetectorRef.detectChanges();
    }
    
    // Wait for images/assets to load
    await this.waitForImages(hostElement);
    
    // For very large datasets (50+ companies), disable smart page breaks
    // They can cause issues with empty pages from spacers, html2pdf's default pagination handles large content better
    const totalCompanyCount = componentRef.instance.reportData?.companies?.length || 0;
    if (totalCompanyCount <= 50) {
      // Apply smart page break logic only for smaller datasets
    this.applySmartPageBreaks(hostElement);
      console.log(`Applied smart page breaks for ${totalCompanyCount} companies`);
    } else {
      console.log(`Skipping smart page breaks for large dataset (${totalCompanyCount} companies). Using html2pdf default pagination.`);
    }
    
    return hostElement;
  }

  /**
   * Smart page break algorithm: Adds page-break classes to elements
   * that should start on new pages, using html2pdf's pagebreak mode
   */
  private applySmartPageBreaks(container: HTMLElement): void {
    // Add page-break-before class to all company sections (including first)
    // Every company should start on a new page
    const companySections = container.querySelectorAll<HTMLElement>('.company-group-section');
    companySections.forEach((section, index) => {
      // Apply page break to all companies (including first)
        section.classList.add('pdf-break-before', 'page-break-before');
        // Also add data attribute for html2pdf pagebreak mode
        section.setAttribute('data-page-break', 'before');
        // Add inline style as fallback
        section.style.pageBreakBefore = 'always';
        section.style.breakBefore = 'page';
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
            const spacer = this.document.createElement('div');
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
    
    // Calculate safe dimensions - html2canvas has limits (~16k pixels practical)
    const MAX_SAFE_HEIGHT = 15000; // Safe limit for html2canvas (below 16k pixel limit)
    const contentHeight = element.scrollHeight || 1123;
    const contentWidth = element.scrollWidth || 794;
    
    // For very tall content, we need to let html2pdf handle pagination
    // Don't set height if content exceeds safe limit - let html2pdf chunk it
    const useExplicitHeight = contentHeight <= MAX_SAFE_HEIGHT;
    
    console.log('PDF Conversion - Content dimensions:', {
      width: contentWidth,
      height: contentHeight,
      estimatedPages: Math.ceil(contentHeight / 1123), // Rough estimate
      usingExplicitHeight: useExplicitHeight
    });
    
    const html2canvasOptions: any = {
        scale: 2,
        useCORS: true,
      logging: true, // Enable for debugging large PDFs
        letterRendering: true,
        backgroundColor: '#ffffff',
      width: contentWidth,
      windowWidth: contentWidth,
    };
    
    // Only set height if content is within safe limits
    // For larger content, html2pdf will handle pagination automatically
    if (useExplicitHeight) {
      html2canvasOptions.height = contentHeight;
      html2canvasOptions.windowHeight = contentHeight;
    } else {
      // For very large content, use a reasonable viewport height
      // html2pdf will automatically scroll and capture in chunks
      html2canvasOptions.height = MAX_SAFE_HEIGHT;
      html2canvasOptions.windowHeight = MAX_SAFE_HEIGHT;
      console.warn(`Content height (${contentHeight}px) exceeds safe limit. Using chunked rendering.`);
    }
    
    // Add onclone callback to html2canvas options
    html2canvasOptions.onclone = (clonedDoc: Document, clonedElement: HTMLElement) => {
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
          
          // Re-apply smart page breaks in cloned document ONLY for smaller datasets
          // For large datasets, let html2pdf handle pagination naturally to avoid empty pages
          const clonedContainer = clonedDoc.querySelector('.pdf-template-container') as HTMLElement;
          if (clonedContainer) {
            const companyElements = clonedContainer.querySelectorAll('.company-group-section').length;
            if (companyElements <= 50) {
              // Only apply smart breaks for smaller datasets
            this.applySmartPageBreaks(clonedContainer);
            } else {
              console.log(`Skipping smart page breaks in clone for large dataset (${companyElements} companies)`);
          }
        }
        };
    
    const options: any = {
      margin: [10, 10, 10, 10],
      filename: 'company-report.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: html2canvasOptions,
      jsPDF: { 
        unit: 'mm', 
        format: 'a4', 
        orientation: 'portrait',
        compress: true
      },
      // For large content, use css mode which handles pagination better
      // For very large content (>50 companies), html2pdf will automatically split
      pagebreak: { 
        mode: useExplicitHeight ? ['avoid-all', 'css', 'legacy'] : ['css', 'legacy'],
        before: '.pdf-break-before, .page-break-before, .pdf-page-break-marker, .pdf-page-break-spacer, [data-page-break="before"], .company-group-section[data-page-break="before"]',
        after: '.pdf-break-after, .page-break-after',
        avoid: ['.pdf-no-break', '.pdf-keep-together', 
                '.statistics-container', '.financial-container', 
                '.credits-meter-container', '.credit-usage-breakdown', 
                '.subscription-details-container', '.subscription-section',
                '.subscription-compact-grid', '.subscription-item-compact',
                '.company-name-header', '.company-details-section', 
                '.statistics-section', '.interview-subsection']
      },
      // Enable enable-local-file-access for better rendering of local resources
      enableLinks: false
    };
    
    try {
      // For very large content, increase timeout (10 minutes for 80+ pages)
      const timeoutDuration = contentHeight > MAX_SAFE_HEIGHT ? 600000 : 300000; // 10 min vs 5 min
      
      // Dynamically import html2pdf only in browser to avoid SSR issues
      const html2pdf = (await import('html2pdf.js')).default;
      
      console.log(`Starting PDF conversion with ${timeoutDuration / 1000}s timeout...`);
      
      const pdfBlob = await Promise.race([
        html2pdf().set(options).from(element).outputPdf('blob'),
        new Promise<Blob>((_, reject) => 
          setTimeout(() => reject(new Error(`PDF generation timeout after ${timeoutDuration / 1000}s: Content too large or processing took too long`)), timeoutDuration)
        )
      ]);
      
      console.log('PDF conversion completed successfully. Blob size:', (pdfBlob as Blob).size, 'bytes');
      
      // Restore original styles
      element.style.visibility = originalVisibility;
      element.style.position = originalPosition;
      
      return pdfBlob as Blob;
    } catch (error: any) {
      // Restore original styles on error
      element.style.visibility = originalVisibility;
      element.style.position = originalPosition;
      console.error('Error converting to PDF:', error);
      console.error('Error details:', {
        message: error?.message,
        stack: error?.stack,
        contentHeight: contentHeight,
        contentWidth: contentWidth
      });
      throw new Error(`PDF generation failed: ${error?.message || 'Unknown error. Content may be too large for html2canvas.'}`);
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
