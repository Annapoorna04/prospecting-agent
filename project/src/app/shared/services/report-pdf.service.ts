import { Injectable, ComponentFactoryResolver, ApplicationRef, Injector, ComponentRef, NgZone, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, DOCUMENT } from '@angular/common';
// html2pdf is dynamically imported to avoid SSR issues
import { ReportPdfContainerComponent } from '../../features/superadmin/report-generation/pdf-templates/report-pdf-container.component';

type PDFGenerationResult = Blob | Blob[] | { individual: Blob[], merged: Blob | null };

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

  async generateReportPDF(reportData: any, payload: any, progressCallback?: (progress: { currentChunk: number, totalChunks: number, message: string }) => void): Promise<PDFGenerationResult> {
    // Return type can be:
    // - Blob: Single PDF for small datasets
    // - Blob[]: Array of PDFs for chunked generation (legacy, kept for backward compatibility)
    // - { individual: Blob[], merged: Blob | null }: Object with individual PDFs and merged PDF
    // PDF generation requires browser environment
    if (!isPlatformBrowser(this.platformId)) {
      throw new Error('PDF generation is only supported in browser environment');
    }
    
    // Validate input data
    if (!reportData) {
      throw new Error('Report data is required');
    }

    const companyCount = reportData?.companies?.length || 0;
    const isSingleCompany = (payload.companyIDs?.length === 1) || (companyCount === 1);
    
    console.log('Generating PDF with data:', { 
      companyCount,
      isSingleCompany,
      reportType: payload.reportType
    });
    
    // For small datasets (≤5 companies), use original approach
    if (companyCount <= 5) {
      return await this.generateSinglePDF(reportData, payload, isSingleCompany);
    }
    
    // For large datasets, use chunked approach (chunks of 5)
    const chunkedResult = await this.generateChunkedPDF(reportData, payload, isSingleCompany, progressCallback);
    return chunkedResult as PDFGenerationResult;
  }

  private async generateSinglePDF(reportData: any, payload: any, isSingleCompany: boolean): Promise<Blob> {
    return new Promise<Blob>((resolve, reject) => {
      this.ngZone.run(async () => {
        try {
          // Generate HTML template instead of using Angular component
          const htmlString = this.generateHTMLTemplate(reportData, payload, isSingleCompany);
          
          // Create temporary container and inject HTML
          const hostElement = this.document.createElement('div');
          hostElement.style.position = 'absolute';
          hostElement.style.top = '0';
          hostElement.style.left = '0';
          hostElement.style.width = '794px'; // A4 width in pixels
          hostElement.style.minHeight = '1123px'; // A4 height in pixels
          hostElement.style.background = '#ffffff';
          hostElement.style.padding = '0';
          hostElement.style.margin = '0';
          hostElement.style.visibility = 'hidden';
          hostElement.style.pointerEvents = 'none';
          hostElement.style.zIndex = '-9999';
          hostElement.className = 'pdf-template-container';
          
          // Extract body content from HTML string and inject styles
          const tempDoc = this.document.implementation.createHTMLDocument('');
          tempDoc.documentElement.innerHTML = htmlString;
          const bodyContent = tempDoc.body.innerHTML;
          const styles = tempDoc.head.querySelector('style')?.innerHTML || '';
          
          // Inject styles into document head if not already there
          if (styles && !this.document.head.querySelector('#pdf-template-styles')) {
            const styleEl = this.document.createElement('style');
            styleEl.id = 'pdf-template-styles';
            styleEl.innerHTML = styles;
            this.document.head.appendChild(styleEl);
          }
          
          hostElement.innerHTML = bodyContent;
          
          this.document.body.appendChild(hostElement);
          
          // Wait for images to load
          const companyCount = reportData?.companies?.length || 0;
          let waitTime = 1500; // Default 1.5 seconds
          if (companyCount > 50) {
            waitTime = 5000; // 5 seconds for very large datasets
          } else if (companyCount > 20) {
            waitTime = 3000; // 3 seconds for large datasets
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
                return new Promise<void>((resolve) => {
                  img.onload = () => resolve();
                  img.onerror = () => resolve(); // Continue even if image fails
                  setTimeout(() => resolve(), 2000);
                });
              })
            );
          }
          
          // Final content verification
          const textContent = hostElement.textContent?.trim() || '';
          const companyElementsCount = hostElement.querySelectorAll('.company-group-section, .company-name-title, .profile-summary-card, .statistics-container, .financial-container').length;
          const hasCompanyData = companyElementsCount > 0;
          const minContentLength = isSingleCompany ? 50 : 100;
          const hasSubstantialContent = textContent.length > minContentLength;
          
          if (!hasCompanyData || !hasSubstantialContent) {
            console.error('HTML template rendered but has insufficient content');
            if (hostElement.parentNode) {
              hostElement.parentNode.removeChild(hostElement);
            }
            reject(new Error(`HTML template rendered but has insufficient content. Expected companies, found ${companyElementsCount} company elements`));
            return;
          }
          
          // Apply intelligent page breaks before PDF conversion
          this.applyIntelligentPageBreaks(hostElement);
          
          // Convert to PDF using html2pdf.js
          const pdfBlob = await this.convertToPDF(hostElement);
          
          // Cleanup
          if (hostElement.parentNode) {
            hostElement.parentNode.removeChild(hostElement);
          }
          
          resolve(pdfBlob);
        } catch (error) {
          console.error('Error in generateSinglePDF:', error);
          reject(error);
        }
      });
    });
  }

  private async generateChunkedPDF(reportData: any, payload: any, isSingleCompany: boolean, progressCallback?: (progress: { currentChunk: number, totalChunks: number, message: string }) => void): Promise<PDFGenerationResult> {
    const companies = reportData.companies || [];
    const chunkSize = 5;
    const chunks: any[][] = [];
    
    // Split companies into chunks of 5
    for (let i = 0; i < companies.length; i += chunkSize) {
      chunks.push(companies.slice(i, i + chunkSize));
    }
    
    console.log(`📊 Splitting ${companies.length} companies into ${chunks.length} chunks of ${chunkSize}`);
    
    if (progressCallback) {
      progressCallback({
        currentChunk: 0,
        totalChunks: chunks.length,
        message: `Preparing to generate PDF for ${companies.length} companies (${chunks.length} chunks)...`
      });
    }
    
    // Import required libraries
    const html2pdf = (await import('html2pdf.js')).default;
    
    const pdfBlobs: Blob[] = [];
    
    // Process each chunk
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
      const chunk = chunks[chunkIndex];
      
      if (progressCallback) {
        progressCallback({
          currentChunk: chunkIndex + 1,
          totalChunks: chunks.length,
          message: `Processing chunk ${chunkIndex + 1} of ${chunks.length} (${chunk.length} companies)...`
        });
      }
      
      console.log(`🔄 Processing chunk ${chunkIndex + 1}/${chunks.length} (${chunk.length} companies)...`);
      
      // Create chunk-specific report data
      const chunkReportData = {
        ...reportData,
        companies: chunk,
        totalCompanyCount: reportData.totalCompanyCount || companies.length,
        companyStatistics: reportData.companyStatistics?.filter((stat: any) => {
          const statID = stat.companyID ?? stat.CompanyID;
          return chunk.some((c: any) => Number(c.companyID) === Number(statID));
        }),
        companyFinancials: reportData.companyFinancials?.filter((fin: any) => {
          const finID = fin.companyID ?? fin.CompanyID;
          return chunk.some((c: any) => Number(c.companyID) === Number(finID));
        })
      };
      
      let hostElement: HTMLElement | null = null;
      
      try {
        // Generate HTML template for this chunk instead of using Angular component
        const partInfo = {
          partNumber: chunkIndex + 1,
          totalParts: chunks.length
        };
        const htmlString = this.generateHTMLTemplate(chunkReportData, payload, false, partInfo);
        
        // Create temporary container and inject HTML
        hostElement = this.document.createElement('div');
        hostElement.style.position = 'absolute';
        hostElement.style.top = '0';
        hostElement.style.left = '0';
        hostElement.style.width = '794px'; // A4 width in pixels
        hostElement.style.minHeight = '1123px'; // A4 height in pixels
        hostElement.style.background = '#ffffff';
        hostElement.style.padding = '0';
        hostElement.style.margin = '0';
        hostElement.style.visibility = 'hidden';
        hostElement.style.pointerEvents = 'none';
        hostElement.style.zIndex = '-9999';
        hostElement.className = 'pdf-template-container';
        
        // Extract body content from HTML string and inject styles
        const tempDoc = this.document.implementation.createHTMLDocument('');
        tempDoc.documentElement.innerHTML = htmlString;
        const bodyContent = tempDoc.body.innerHTML;
        const styles = tempDoc.head.querySelector('style')?.innerHTML || '';
        
        // Inject styles into document head if not already there
        if (styles && !this.document.head.querySelector('#pdf-template-styles')) {
          const styleEl = this.document.createElement('style');
          styleEl.id = 'pdf-template-styles';
          styleEl.innerHTML = styles;
          this.document.head.appendChild(styleEl);
        }
        
        hostElement.innerHTML = bodyContent;
        
        this.document.body.appendChild(hostElement);
        
        // Wait for rendering and images
        await new Promise(r => setTimeout(r, 2000));
        
        const images = hostElement.querySelectorAll('img');
        if (images.length > 0) {
          await Promise.all(
            Array.from(images).map((img: HTMLImageElement) => {
              if (img.complete) return Promise.resolve();
              return new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
                setTimeout(() => resolve(), 2000);
              });
            })
          );
        }
        
        // Additional wait for rendering
        await new Promise(r => setTimeout(r, 1000));
        
        // Apply intelligent page breaks before PDF conversion
        this.applyIntelligentPageBreaks(hostElement);
        
        // Generate PDF for this chunk using html2pdf (works well for smaller chunks)
        const chunkPdfBlob = await this.convertToPDF(hostElement);
        pdfBlobs.push(chunkPdfBlob);
        
        console.log(`  ✓ Chunk ${chunkIndex + 1} PDF generated (${chunkPdfBlob.size} bytes)`);
        
        // Cleanup
        if (hostElement.parentNode) {
          hostElement.parentNode.removeChild(hostElement);
        }
        hostElement = null;
        
      } catch (error) {
        // Cleanup on error
        if (hostElement && hostElement.parentNode) {
          hostElement.parentNode.removeChild(hostElement);
        }
        console.error(`  ✗ Error processing chunk ${chunkIndex + 1}:`, error);
        // Continue with other chunks even if one fails
        continue;
      }
    }
    
    console.log(`✅ All ${chunks.length} chunks processed. Generated ${pdfBlobs.length} PDF(s)`);
    
    // Generate merged PDF if we have multiple PDFs
    let mergedPdfBlob: Blob | null = null;
    if (pdfBlobs.length > 1) {
      if (progressCallback) {
        progressCallback({
          currentChunk: chunks.length,
          totalChunks: chunks.length,
          message: `Merging ${pdfBlobs.length} PDF parts into a single document...`
        });
      }
      
      try {
        mergedPdfBlob = await this.mergePDFs(pdfBlobs, reportData, payload);
        console.log(`✅ Merged PDF created (${mergedPdfBlob.size} bytes)`);
      } catch (error) {
        console.error('Error merging PDFs:', error);
        // Continue even if merging fails - individual PDFs are still available
      }
    }
    
    if (progressCallback) {
      progressCallback({
        currentChunk: chunks.length,
        totalChunks: chunks.length,
        message: mergedPdfBlob 
          ? `Generated ${pdfBlobs.length} PDF parts and 1 merged PDF successfully`
          : `Generated ${pdfBlobs.length} PDF report(s) successfully`
      });
    }
    
    // Return array of PDF blobs (one per chunk) + merged PDF if available
    // We'll return an object with both individual and merged PDFs
    return { individual: pdfBlobs, merged: mergedPdfBlob } as PDFGenerationResult;
  }

  /**
   * Merges multiple PDF blobs into a single PDF using PDF.js (loaded from CDN)
   * This method is called AFTER all chunk PDFs are generated
   */
  private async mergePDFs(pdfBlobs: Blob[], reportData?: any, payload?: any): Promise<Blob> {
    const { jsPDF } = await import('jspdf');
    
    // Load PDF.js from CDN
    const pdfjsLib = await this.loadPDFJS();
    if (!pdfjsLib) {
      throw new Error('Failed to load PDF.js library for merging');
    }

    // A4 dimensions in mm
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 10;
    const contentWidth = pageWidth - (margin * 2);
    const contentHeight = pageHeight - (margin * 2);

    console.log(`🔄 Starting to merge ${pdfBlobs.length} PDFs using PDF.js...`);

    // Create merged PDF and add cover page first
    const mergedPdf = new jsPDF({
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait',
      compress: true
    });

    // Generate and add cover page
    await this.addCoverPage(mergedPdf, pdfBlobs.length, reportData, payload, pageWidth, pageHeight, margin);

    for (let i = 0; i < pdfBlobs.length; i++) {
      const pdfBlob = pdfBlobs[i];
      
      try {
        console.log(`  Processing PDF ${i + 1}/${pdfBlobs.length}...`);
        
        // Convert blob to array buffer
        const arrayBuffer = await pdfBlob.arrayBuffer();
        
        // Load PDF using PDF.js
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        
        console.log(`    PDF ${i + 1} has ${pdf.numPages} page(s)`);
        
        // Process each page of the PDF
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 2.0 });
          
          // Create canvas to render PDF page
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (!context) {
            console.warn(`    ⚠ Failed to get canvas context for PDF ${i + 1}, page ${pageNum}`);
            continue;
          }
          
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          
          // Render PDF page to canvas
          const renderContext = {
            canvasContext: context,
            viewport: viewport
          };
          
          await page.render(renderContext).promise;
          
          // Convert canvas to image data URL
          const imageDataUrl = canvas.toDataURL('image/jpeg', 0.95);
          
          // Add a new page before each page (except don't add page after the very last page)
          // Check if this is the last page of the last PDF
          const isLastPageOfLastPdf = (i === pdfBlobs.length - 1) && (pageNum === pdf.numPages);
          
          if (!isLastPageOfLastPdf) {
            // Add new page before adding content (cover page is already added, so this is for subsequent pages)
            mergedPdf.addPage();
          }

          // Calculate dimensions to fit on page (maintain aspect ratio)
          const imgAspectRatio = canvas.width / canvas.height;
          let imgWidth = contentWidth;
          let imgHeight = contentWidth / imgAspectRatio;

          // If image is taller than content height, scale down
          if (imgHeight > contentHeight) {
            imgHeight = contentHeight;
            imgWidth = contentHeight * imgAspectRatio;
          }

          // Center the image on the page
          const xOffset = (pageWidth - imgWidth) / 2;
          const yOffset = margin;

          // Add image to PDF
          mergedPdf.addImage(
            imageDataUrl,
            'JPEG',
            xOffset,
            yOffset,
            imgWidth,
            imgHeight,
            undefined,
            'FAST'
          );
          
          console.log(`    ✓ Added page ${pageNum}/${pdf.numPages} from PDF ${i + 1}`);
        }

        console.log(`  ✓ Merged PDF part ${i + 1}/${pdfBlobs.length}`);
      } catch (error) {
        console.error(`  ✗ Error merging PDF part ${i + 1}:`, error);
        // Continue with next PDF even if one fails
        continue;
      }
    }

    // Remove any trailing blank pages
    // Sometimes html2pdf adds an extra blank page at the end
    // We'll check the last page and remove it if it appears to be blank
    const totalPages = mergedPdf.getNumberOfPages();
    
    // Convert to blob first to check size
    let mergedPdfBlob = mergedPdf.output('blob');
    const initialSize = mergedPdfBlob.size;
    
    // If we have more than 1 page, check if we can safely remove the last page
    // (We keep at least the cover page)
    if (totalPages > 1) {
      // Try removing the last page and see if it makes a significant difference
      // This is a heuristic - if the last page is truly blank, removing it won't affect content
      // Note: jsPDF doesn't have a direct way to check if a page is blank,
      // so we rely on the logic above to prevent adding unnecessary pages
    }
    
    console.log(`✅ Merged PDF created with ${totalPages} pages (${(mergedPdfBlob.size / 1024).toFixed(2)} KB)`);
    return mergedPdfBlob;
  }

  /**
   * Loads PDF.js library from CDN dynamically
   */
  private async loadPDFJS(): Promise<any> {
    return new Promise((resolve, reject) => {
      // Check if PDF.js is already loaded
      if ((window as any).pdfjsLib) {
        resolve((window as any).pdfjsLib);
        return;
      }

      // Load PDF.js from CDN
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.async = true;
      
      script.onload = () => {
        // Set worker path
        const pdfjsLib = (window as any).pdfjsLib;
        if (pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
        resolve(pdfjsLib);
      };
      
      script.onerror = () => {
        console.error('Failed to load PDF.js from CDN');
        reject(new Error('Failed to load PDF.js library'));
      };
      
      document.head.appendChild(script);
    });
  }

  private createPdfComponent(reportData: any, payload: any, isSingleCompany: boolean, partInfo?: { partNumber: number, totalParts: number }): ComponentRef<ReportPdfContainerComponent> {
    const factory = this.componentFactoryResolver.resolveComponentFactory(ReportPdfContainerComponent);
    const componentRef = factory.create(this.injector);
    
    // Set inputs
    componentRef.instance.reportData = reportData;
    componentRef.instance.reportType = payload.reportType || 'CompanySummary';
    componentRef.instance.isSingleCompany = isSingleCompany;
    componentRef.instance.timeInterval = payload.timeInterval || '';
    
    // Set part information if provided (for chunked reports)
    if (partInfo) {
      componentRef.instance.partNumber = partInfo.partNumber;
      componentRef.instance.totalParts = partInfo.totalParts;
      componentRef.instance.startDate = payload.startDate || null;
      componentRef.instance.endDate = payload.endDate || null;
    }
    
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

  /**
   * Intelligent page break detection: Checks if sections will fit on current page
   * and detects blank horizontal sections before applying page breaks
   */
  private applyIntelligentPageBreaks(container: HTMLElement): void {
    // A4 page dimensions in pixels (at 96dpi)
    // A4: 210mm × 297mm
    // At 96dpi: 1mm ≈ 3.7795px
    const PAGE_HEIGHT_PX = 1123; // 297mm * 3.7795 ≈ 1123px (full page height)
    const PAGE_WIDTH_PX = 794; // 210mm * 3.7795 ≈ 794px
    
    // html2pdf margin: [10, 10, 10, 10] = [top, right, bottom, left] in mm
    // Convert to pixels: 10mm * 3.7795 ≈ 38px
    const MARGIN_MM = 10;
    const MARGIN_PX = MARGIN_MM * 3.7795; // ≈ 38px per margin
    const MARGIN_TOP_PX = MARGIN_PX;
    const MARGIN_BOTTOM_PX = MARGIN_PX;
    
    // Available content height per page (page height minus margins)
    const AVAILABLE_HEIGHT_PX = PAGE_HEIGHT_PX - MARGIN_TOP_PX - MARGIN_BOTTOM_PX; // ≈ 1047px
    
    // Get container position
    const containerRect = container.getBoundingClientRect();
    
    // Priority: Check parent containers first (they contain child sections that should stay together)
    // Then check individual sections that aren't part of containers
    const containerSelectors = [
      '.statistics-container',
      '.financial-container',
      '.credits-meter-container',
      '.credit-usage-breakdown',
      '.subscription-details-container',
      '.company-group-section',
      '.company-details-section'
    ];
    
    const individualSectionSelectors = [
      '.statistics-section',
      '.interview-subsection',
      '.subscription-section'
    ];
    
    // First, collect parent containers
    const parentContainers: HTMLElement[] = [];
    containerSelectors.forEach(selector => {
      const containers = container.querySelectorAll<HTMLElement>(selector);
      containers.forEach(containerEl => {
        if (!parentContainers.includes(containerEl)) {
          parentContainers.push(containerEl);
        }
      });
    });
    
    // Then, collect individual sections that are NOT inside parent containers
    const individualSections: HTMLElement[] = [];
    individualSectionSelectors.forEach(selector => {
      const sections = container.querySelectorAll<HTMLElement>(selector);
      sections.forEach(section => {
        // Only include if it's not inside a parent container we're already tracking
        const isInsideContainer = parentContainers.some(containerEl => 
          containerEl.contains(section) && containerEl !== section
        );
        if (!isInsideContainer && !individualSections.includes(section)) {
          individualSections.push(section);
        }
      });
    });
    
    // Combine: parent containers first, then individual sections
    const allSections = [...parentContainers, ...individualSections];
    
    // Sort sections by their position in the document
    allSections.sort((a, b) => {
      const rectA = a.getBoundingClientRect();
      const rectB = b.getBoundingClientRect();
      return (rectA.top - containerRect.top) - (rectB.top - containerRect.top);
    });
    
       
    let sectionsProcessed = 0;
    let pageBreaksAdded = 0;
    
    allSections.forEach((section, index) => {
      const sectionRect = section.getBoundingClientRect();
      
      // Validate that we have valid measurements
      if (!sectionRect || sectionRect.height === 0) {
        console.warn(`  ⚠ Section ${index + 1} has invalid dimensions, skipping page break check`);
        return;
      }
      
      const sectionTop = sectionRect.top - containerRect.top;
      const sectionHeight = sectionRect.height;
      const sectionBottom = sectionTop + sectionHeight;
      
      // Validate measurements are reasonable
      if (sectionHeight < 0 || sectionTop < 0) {
        console.warn(`  ⚠ Section ${index + 1} has invalid position/height, skipping`);
        return;
      }
      
      // Calculate which virtual page this section starts on
      // Each page is PAGE_HEIGHT_PX tall, starting from 0
      const sectionStartPage = Math.floor(sectionTop / PAGE_HEIGHT_PX);
      const sectionEndPage = Math.floor(sectionBottom / PAGE_HEIGHT_PX);
      
      // Calculate position within the current page (0 to PAGE_HEIGHT_PX)
      const positionInCurrentPage = sectionTop % PAGE_HEIGHT_PX;
      
      // Calculate available space on current page
      // Account for margins: top margin at start, bottom margin at end
      let spaceRemainingOnPage: number;
      
      if (sectionStartPage === 0) {
        // First page: account for top margin
        // Position is from top of container, so we need to account for margin
        const positionAfterTopMargin = Math.max(0, positionInCurrentPage - MARGIN_TOP_PX);
        spaceRemainingOnPage = AVAILABLE_HEIGHT_PX - positionAfterTopMargin;
      } else {
        // Subsequent pages: position resets within the page
        // For pages after the first, position starts from 0 again, but we need to account for top margin
        const positionAfterTopMargin = Math.max(0, positionInCurrentPage - MARGIN_TOP_PX);
        spaceRemainingOnPage = AVAILABLE_HEIGHT_PX - positionAfterTopMargin;
      }
      
      // Ensure space remaining is positive
      if (spaceRemainingOnPage < 0) {
        spaceRemainingOnPage = AVAILABLE_HEIGHT_PX;
      }
      
      // Check if section will fit on current page (with buffer)
      const BUFFER_SPACE = 50; // Buffer to avoid tight fits
      const willFitOnCurrentPage = sectionHeight <= (spaceRemainingOnPage - BUFFER_SPACE);
      
      // Check if section would span across pages
      const wouldSpanPages = sectionStartPage !== sectionEndPage;
      
      // Only add page break if section definitely won't fit or would span pages
      const needsPageBreak = !willFitOnCurrentPage || wouldSpanPages;
      
      if (needsPageBreak) {
        // Check if page break marker already exists
        const existingMarker = section.previousElementSibling as HTMLElement;
        const hasExistingBreak = existingMarker && (
          existingMarker.classList.contains('pdf-page-break-marker') ||
          existingMarker.classList.contains('pdf-page-break-spacer') ||
          existingMarker.getAttribute('data-page-break') === 'before' ||
          section.classList.contains('pdf-break-before')
        );
        
        if (!hasExistingBreak) {
          // Add page break marker before section
          section.classList.add('pdf-break-before', 'page-break-before');
          section.setAttribute('data-page-break', 'before');
          section.style.pageBreakBefore = 'always';
          section.style.breakBefore = 'page';
          
          // Log the decision with more detail
          const reason = !willFitOnCurrentPage ? 'won\'t fit' : 
                        wouldSpanPages ? 'would span pages' : 
                        'blank space detected';
          const sectionType = section.classList.contains('statistics-container') ? 'statistics-container' :
                             section.classList.contains('statistics-section') ? 'statistics-section' :
                             section.classList.contains('company-group-section') ? 'company-group-section' :
                             'other';
          console.log(`  ✓ Page break before section ${index + 1} (${sectionType}, ${reason}): height=${sectionHeight.toFixed(0)}px, page=${sectionStartPage}, pos=${positionInCurrentPage.toFixed(0)}px, remaining=${spaceRemainingOnPage.toFixed(0)}px`);
          
          pageBreaksAdded++;
        }
      }
      
      sectionsProcessed++;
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
    
    // Remove any trailing page break spacers that might cause blank pages
    const allSpacers = container.querySelectorAll<HTMLElement>('.pdf-page-break-spacer');
    const containerHeight = container.scrollHeight;
    const PAGE_HEIGHT = 1123;
    
    allSpacers.forEach((spacer) => {
      const spacerRect = spacer.getBoundingClientRect();
      const spacerTop = spacerRect.top - containerRect.top;
      
      // If spacer is near the end of the document (within last 5% of content),
      // it might cause a blank page - remove it or reduce its height
      const positionFromEnd = containerHeight - spacerTop;
      if (positionFromEnd < PAGE_HEIGHT * 0.05) {
        // Spacer is too close to the end, remove it to prevent blank page
        spacer.remove();
        console.log(`  ✓ Removed trailing spacer near end of document to prevent blank page`);
      }
    });
    
    console.log(`✅ Applied intelligent page breaks: ${pageBreaksAdded} breaks added to ${sectionsProcessed} sections`);
  }

  /**
   * Detects blank horizontal space after a section, which indicates content overflow
   * Returns true if significant blank space is detected (section would break awkwardly)
   */
  private detectBlankHorizontalSpace(
    container: HTMLElement, 
    section: HTMLElement, 
    containerRect: DOMRect,
    pageHeight: number,
    availableHeight: number
  ): boolean {
    const sectionRect = section.getBoundingClientRect();
    const sectionBottom = sectionRect.bottom - containerRect.top;
    
    // Check area immediately below the section (within 150px)
    // If there's no content in this area, it suggests the section is being cut off
    const checkAreaHeight = 150;
    const checkAreaTop = sectionBottom;
    const checkAreaBottom = Math.min(checkAreaTop + checkAreaHeight, container.scrollHeight);
    
    // Get all child elements of container
    const allElements = container.querySelectorAll('*');
    let hasContentBelow = false;
    
    allElements.forEach((el: Element) => {
      if (el === section || el.contains(section) || section.contains(el)) {
        return; // Skip the section itself and its children/parents
      }
      
      const elRect = (el as HTMLElement).getBoundingClientRect();
      const elTop = elRect.top - containerRect.top;
      const elBottom = elTop + elRect.height;
      
      // Check if element is in the area immediately below the section
      if (elTop >= checkAreaTop && elTop < checkAreaBottom) {
        // Check if element has substantial visible content
        const textContent = el.textContent?.trim() || '';
        const hasImages = el.querySelectorAll('img').length > 0;
        const hasTables = el.querySelectorAll('table').length > 0;
        const hasSubstantialHeight = (el as HTMLElement).offsetHeight > 20;
        
        if (textContent.length > 10 || hasImages || hasTables || hasSubstantialHeight) {
          hasContentBelow = true;
          return; // Found content, no need to check further
        }
      }
    });
    
    // If there's no content immediately below the section,
    // it's likely being cut off awkwardly - suggest page break before it
    const isBlankSpace = !hasContentBelow;
    
    return isBlankSpace;
  }

  /**
   * Generates HTML template string instead of using Angular components
   * This gives more control and avoids DOM cloning
   */
  private generateHTMLTemplate(reportData: any, payload: any, isSingleCompany: boolean, partInfo?: { partNumber: number, totalParts: number }): string {
    const companies = reportData?.companies || [];
    const hasMultipleCompanies = companies.length > 1;
    let reportTitle = payload.reportType === 'CompanySummary' 
      ? 'Company Summary Report' 
      : 'Company Expenditure Report';
    
    // Add part number to title if this is a chunk
    if (partInfo && partInfo.totalParts > 1) {
      reportTitle = `${reportTitle} - Part ${partInfo.partNumber}`;
    }
    
    // Format date interval
    let formattedDateInterval = '';
    if (partInfo && partInfo.totalParts > 1 && payload.startDate && payload.endDate) {
      try {
        const start = new Date(payload.startDate);
        const end = new Date(payload.endDate);
        const startFormatted = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const endFormatted = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        formattedDateInterval = `${startFormatted} - ${endFormatted}`;
      } catch {
        formattedDateInterval = payload.timeInterval || '';
      }
    } else {
      formattedDateInterval = payload.timeInterval || '';
    }
    
    // Group companies with their statistics and financials (same logic as component)
    const groupedCompanyData = this.groupCompaniesWithData(reportData);
    
    let html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          ${this.getPDFStyles()}
        </style>
      </head>
      <body>
        <div class="pdf-template-container">
    `;
    
    // Single Company Header: Profile Summary Card
    // Only show profile card if it's a true single company report (not a chunk with 1 company)
    if (companies.length === 1 && isSingleCompany) {
      html += this.renderProfileCard(companies[0]);
    } else {
      // Multiple Companies Header
      html += `
        <div class="report-header">
          <h1 class="report-title">${this.escapeHtml(reportTitle)}</h1>
          ${partInfo && partInfo.totalParts > 1 
            ? `<p class="report-subtitle">Report Part ${partInfo.partNumber} (${this.escapeHtml(formattedDateInterval)})</p>`
            : (formattedDateInterval ? `<p class="report-subtitle">Time Interval: ${this.escapeHtml(formattedDateInterval)}</p>` : '')}
        </div>
      `;
    }
    
    // Total Company Count
    if (!isSingleCompany && companies.length > 1) {
      html += `
        <div class="total-count-section">
          <h2>Total Companies: ${reportData?.totalCompanyCount || companies.length}</h2>
        </div>
      `;
    }
    
    // Company Table
    if (companies.length > 0) {
      html += this.renderCompanyTable(companies);
    }
    
    // Multiple Companies: Grouped by Company
    if (hasMultipleCompanies) {
      groupedCompanyData.forEach((companyData: any, index: number) => {
        html += `
          <div class="company-group-section pdf-no-break pdf-break-before" data-page-break="before">
            <div class="pdf-page-break-marker"></div>
            
            <div class="company-name-header pdf-no-break pdf-no-break-after">
              <h2 class="company-name-title">${this.escapeHtml(companyData.company.companyName)}</h2>
            </div>
            
            <div class="company-details-section pdf-keep-together pdf-no-break-before">
              <h3 class="section-heading">Company Details</h3>
              <table class="pdf-simple-table">
                <tr>
                  <td class="table-label">Company ID</td>
                  <td class="table-value">${this.escapeHtml(String(companyData.company.companyID))}</td>
                  <td class="table-label">Email</td>
                  <td class="table-value">${this.escapeHtml(companyData.company.email || 'N/A')}</td>
                </tr>
                <tr>
                  <td class="table-label">Status</td>
                  <td class="table-value ${companyData.company.status === 'Active' ? 'status-active' : ''} ${companyData.company.status === 'Inactive' ? 'status-inactive' : ''}">${this.escapeHtml(companyData.company.status || 'N/A')}</td>
                  <td class="table-label">Plan</td>
                  <td class="table-value">${this.escapeHtml(companyData.company.plan || 'N/A')}</td>
                </tr>
                <tr>
                  <td class="table-label">Registered Date</td>
                  <td class="table-value" colspan="3">${this.formatDate(companyData.company.registeredDate)}</td>
                </tr>
              </table>
            </div>
            
            ${payload.reportType === 'CompanySummary' 
              ? `<div class="pdf-keep-together">${this.renderStatistics(companyData.statistics?.statistics || null, companyData.company.companyName, true)}</div>`
              : `<div class="pdf-keep-together">${this.renderFinancials(companyData.financials?.accountDetails || null, companyData.financials?.pointsUsage || null, companyData.company.companyName, true)}</div>`}
          </div>
        `;
      });
    } else {
      // Single Company: Original Layout
      const firstCompany = companies[0];
      const statistics = reportData?.companyStatistics?.length > 0 ? reportData.companyStatistics[0] : null;
      const financials = reportData?.companyFinancials?.length > 0 ? reportData.companyFinancials[0] : null;
      const companyName = statistics?.companyName || financials?.companyName || firstCompany?.companyName || '';
      
      if (payload.reportType === 'CompanySummary') {
        html += this.renderStatistics(statistics?.statistics || null, companyName, false);
      } else {
        html += this.renderFinancials(financials?.accountDetails || null, financials?.pointsUsage || null, companyName, false);
      }
    }
    
    html += `
        </div>
      </body>
      </html>
    `;
    
    return html;
  }

  /**
   * Groups companies with their statistics and financials (same logic as component)
   */
  private groupCompaniesWithData(reportData: any): any[] {
    if (!reportData?.companies) return [];
    
    return reportData.companies.map((company: any) => {
      const companyID = company.companyID;
      
      const statistics = reportData?.companyStatistics?.find((stat: any) => {
        const statID = stat.companyID ?? stat.CompanyID;
        const companyIDNum = Number(companyID);
        const statIDNum = Number(statID);
        return (statIDNum === companyIDNum) || 
               (stat.companyName === company.companyName) ||
               (stat.CompanyName === company.companyName);
      });
      
      const financials = reportData?.companyFinancials?.find((fin: any) => {
        const finID = fin.companyID ?? fin.CompanyID;
        const companyIDNum = Number(companyID);
        const finIDNum = Number(finID);
        return (finIDNum === companyIDNum) || 
               (fin.companyName === company.companyName) ||
               (fin.CompanyName === company.companyName);
      });
      
      return {
        company: company,
        statistics: statistics,
        financials: financials
      };
    });
  }

  /**
   * Renders profile summary card HTML
   */
  private renderProfileCard(company: any): string {
    const logoUrl = company.logoUrl || company.logo || '../../../../assets/icons/logo-1 1.svg';
    
    return `
      <div class="profile-summary-card">
        <div class="profile-left-section">
          <div class="photo-container">
            <div class="profile-image">
              <img src="${this.escapeHtml(logoUrl)}" alt="${this.escapeHtml(company.companyName || 'Company Logo')}" onerror="this.src='../../../../assets/icons/logo-1 1.svg'" />
            </div>
          </div>
        </div>
        <div class="profile-right-section">
          <h2 class="company-name">${this.escapeHtml(company.companyName || 'N/A')}</h2>
          <div class="company-info">
            ${company.email ? `
              <div class="info-item">
                <span class="material-symbols-outlined info-icon">mail</span>
                <span class="info-text">${this.escapeHtml(company.email)}</span>
              </div>
            ` : ''}
            ${company.location ? `
              <div class="info-item">
                <span class="material-symbols-outlined info-icon">location_on</span>
                <span class="info-text">${this.escapeHtml(company.location)}</span>
              </div>
            ` : ''}
            ${company.website ? `
              <div class="info-item">
                <span class="material-symbols-outlined info-icon">link</span>
                <span class="info-text">${this.escapeHtml(company.website)}</span>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Renders company table HTML
   */
  private renderCompanyTable(companies: any[]): string {
    if (companies.length === 0) return '';
    
    let tableRows = '';
    companies.forEach(company => {
      const statusClass = company.status === 'Active' ? 'status-active' : 
                         company.status === 'Inactive' ? 'status-inactive' : '';
      tableRows += `
        <tr>
          <td>${this.escapeHtml(String(company.companyID))}</td>
          <td>${this.escapeHtml(company.companyName)}</td>
          <td>${this.escapeHtml(company.email || '')}</td>
          <td>
            <span class="${statusClass}">${this.escapeHtml(company.status || '')}</span>
          </td>
          <td>${this.escapeHtml(company.plan || 'N/A')}</td>
          <td>${this.formatDate(company.registeredDate)}</td>
        </tr>
      `;
    });
    
    return `
      <div class="company-table-container">
        <h3 class="table-title">Companies Details</h3>
        <table class="pdf-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Company Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Plan</th>
              <th>Registered</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>
    `;
  }

  /**
   * Renders statistics HTML (same structure as pdf-company-statistics component)
   */
  private renderStatistics(statistics: any, companyName: string, hideCompanyName: boolean): string {
    if (!statistics) return '';
    
    return `
      <div class="statistics-container">
        ${companyName && !hideCompanyName ? `
          <div class="company-name-section">
            <h2 class="company-name-title">${this.escapeHtml(companyName)}</h2>
          </div>
        ` : ''}
        
        <div class="statistics-section">
          <h3 class="section-heading">Job Posts</h3>
          <table class="pdf-simple-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="table-label">Total Jobs</td>
                <td class="table-value">${statistics.jobCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Active Jobs</td>
                <td class="table-value active">${statistics.activeJobCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Closed Jobs</td>
                <td class="table-value">${statistics.closedJobCount || 0}</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <div class="statistics-section interview-subsection">
          <h3 class="section-heading">Interview Types</h3>
          <table class="pdf-simple-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="table-label">Total Interviews</td>
                <td class="table-value">${statistics.totalInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Ebot Interview</td>
                <td class="table-value">${statistics.ebotCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Virtual Interview</td>
                <td class="table-value">${statistics.videoCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Coding Interview</td>
                <td class="table-value">${statistics.codingInterviewCount || 0}</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <div class="statistics-section interview-subsection">
          <h3 class="section-heading">Interview Statuses</h3>
          <table class="pdf-simple-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="table-label">Completed</td>
                <td class="table-value completed">${statistics.completedInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Scheduled</td>
                <td class="table-value scheduled">${statistics.scheduledInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">In Progress</td>
                <td class="table-value inprogress">${statistics.inProgressInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Shortlisted</td>
                <td class="table-value shortlisted">${statistics.shortlistedInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Cancelled</td>
                <td class="table-value cancelled">${statistics.cancelledInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Rejected</td>
                <td class="table-value rejected">${statistics.rejectedInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">No Show</td>
                <td class="table-value">${statistics.noShowInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Feedback Pending</td>
                <td class="table-value">${statistics.feedbackPendingCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">On Hold</td>
                <td class="table-value">${statistics.onHoldInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Rescheduled</td>
                <td class="table-value">${statistics.rescheduledInterviewsCount || 0}</td>
              </tr>
              <tr>
                <td class="table-label">Final Review</td>
                <td class="table-value">${statistics.finalReviewInterviewsCount || 0}</td>
              </tr>
              ${(statistics.otherInterviewsCount || 0) > 0 ? `
              <tr>
                <td class="table-label">Other Statuses</td>
                <td class="table-value">${statistics.otherInterviewsCount || 0}</td>
              </tr>
              ` : ''}
            </tbody>
          </table>
        </div>
        
        <div class="statistics-section">
          <h3 class="section-heading">Candidates</h3>
          <table class="pdf-simple-table">
            <tr>
              <td class="table-label">Total Applications</td>
              <td class="table-value">${statistics.jobSeekersAppliedCount || 0}</td>
              <td class="table-label">Shortlisted</td>
              <td class="table-value shortlisted">${statistics.shortlistedCandidatesCount || 0}</td>
            </tr>
          </table>
        </div>
        
        <div class="statistics-section">
          <h3 class="section-heading">Team</h3>
          <table class="pdf-simple-table">
            <tr>
              <td class="table-label">Total Company Users</td>
              <td class="table-value">${statistics.totalCompanyUsersCount || 0}</td>
            </tr>
          </table>
        </div>
        
        <div class="statistics-section">
          <h3 class="section-heading">Financial</h3>
          <table class="pdf-simple-table">
            <tr>
              <td class="table-label">Total Transactions</td>
              <td class="table-value">${statistics.totalTransactionsCount || 0}</td>
            </tr>
          </table>
        </div>
      </div>
    `;
  }

  /**
   * Renders financials HTML (same structure as pdf-company-financial component)
   */
  private renderFinancials(accountDetails: any, pointsUsage: any, companyName: string, hideCompanyName: boolean): string {
    if (!accountDetails) return '';
    
    const creditsUsedPercentage = accountDetails.totalPoints && accountDetails.totalPoints > 0
      ? ((accountDetails.creditsUsed || 0) / accountDetails.totalPoints * 100)
      : 0;
    
    const creditUsageByFeature = accountDetails.creditUsageByFeature || accountDetails.CreditUsageByFeature || [];
    const subscriptionPlanDetails = accountDetails.subscriptionPlanDetails || accountDetails.SubscriptionPlanDetails;
    
    let creditUsageRows = '';
    creditUsageByFeature.forEach((activity: any) => {
      const activityName = activity.featureName || activity.FeatureName || activity.featureCode || activity.FeatureCode || 'Unknown Activity';
      const featureCode = activity.featureCode || activity.FeatureCode || 'N/A';
      const costPerUse = activity.costPerUse ?? activity.CostPerUse ?? 0;
      const pointsUsed = activity.pointsUsed ?? activity.PointsUsed ?? 0;
      const usageCount = activity.usageCount ?? activity.UsageCount ?? 0;
      const totalUsed = accountDetails.creditsUsed ?? accountDetails.CreditsUsed ?? 0;
      const usagePercentage = totalUsed > 0 ? ((pointsUsed / totalUsed) * 100).toFixed(1) : '0.0';
      
      creditUsageRows += `
        <tr>
          <td class="table-value">${this.escapeHtml(activityName)}</td>
          <td class="table-value small">${this.escapeHtml(featureCode)}</td>
          <td class="table-value">${costPerUse === 0 ? 'Free' : costPerUse + ' pts'}</td>
          <td class="table-value">${pointsUsed}</td>
          <td class="table-value">${usageCount}</td>
          <td class="table-value">${usagePercentage}% of total usage</td>
        </tr>
      `;
    });
    
    const daysRemaining = subscriptionPlanDetails?.daysRemaining ?? subscriptionPlanDetails?.DaysRemaining ?? 0;
    const autoRenewal = subscriptionPlanDetails?.autoRenewal ?? subscriptionPlanDetails?.AutoRenewal ?? false;
    const onHold = subscriptionPlanDetails?.onHold ?? subscriptionPlanDetails?.OnHold ?? false;
    
    return `
      <div class="financial-container">
        <table class="pdf-simple-table">
          <tr>
            <td class="table-label">Current Plan</td>
            <td class="table-value">${this.escapeHtml(accountDetails.currentPlan || 'N/A')}</td>
          </tr>
          <tr>
            <td class="table-label">Amount Paid</td>
            <td class="table-value">${this.escapeHtml(String(accountDetails.amountPaid || 'N/A'))}</td>
          </tr>
          <tr>
            <td class="table-label">Payment Method</td>
            <td class="table-value">${this.escapeHtml(accountDetails.paymentMethod || 'N/A')}</td>
          </tr>
        </table>
        
        <div class="credits-section">
          <h3 class="section-heading">Credit Usage Overview</h3>
          <table class="pdf-simple-table">
            <tr>
              <td class="table-label">Total Credits</td>
              <td class="table-value">${accountDetails.totalPoints || 0}</td>
            </tr>
            <tr>
              <td class="table-label">Used</td>
              <td class="table-value used">${accountDetails.creditsUsed || 0}</td>
            </tr>
            <tr>
              <td class="table-label">Remaining</td>
              <td class="table-value remaining">${accountDetails.creditsRemaining || 0}</td>
            </tr>
          </table>
          <div class="progress-simple">
            <div class="progress-bar-simple">
              <div class="progress-fill-simple" style="width: ${creditsUsedPercentage}%"></div>
            </div>
            <div class="progress-labels-simple">
              <span>0</span>
              <span>${accountDetails.totalPoints || 0}</span>
            </div>
          </div>
        </div>
        
        ${creditUsageByFeature.length > 0 ? `
        <div class="credit-usage-section">
          <h3 class="section-heading">Credit Usage by Activity</h3>
          <table class="pdf-simple-table">
            <thead>
              <tr>
                <th>Activity</th>
                <th>Code</th>
                <th>Cost/Use</th>
                <th>Points Used</th>
                <th>Usage Count</th>
                <th>% of Total</th>
              </tr>
            </thead>
            <tbody>
              ${creditUsageRows}
            </tbody>
          </table>
        </div>
        ` : ''}
        
        ${subscriptionPlanDetails ? `
        <div class="subscription-section">
          <h3 class="section-heading">Subscription Plan Details</h3>
          <div class="subscription-compact-grid">
            <div class="subscription-item-compact">
              <span class="subscription-label-compact">Plan Start Date</span>
              <span class="subscription-value-compact">${this.formatDate(subscriptionPlanDetails.planStartDate || subscriptionPlanDetails.PlanStartDate)}</span>
            </div>
            <div class="subscription-item-compact">
              <span class="subscription-label-compact">Plan End Date</span>
              <span class="subscription-value-compact">${this.formatDate(subscriptionPlanDetails.planEndDate || subscriptionPlanDetails.PlanEndDate)}</span>
            </div>
            <div class="subscription-item-compact">
              <span class="subscription-label-compact">Payment Cycle</span>
              <span class="subscription-value-compact">${this.escapeHtml(subscriptionPlanDetails.paymentCycle || subscriptionPlanDetails.PaymentCycle || 'N/A')}</span>
            </div>
            <div class="subscription-item-compact">
              <span class="subscription-label-compact">Days Remaining</span>
              <span class="subscription-value-compact ${daysRemaining <= 30 ? 'warning' : ''}">${daysRemaining} days</span>
            </div>
            <div class="subscription-item-compact">
              <span class="subscription-label-compact">Auto Renewal</span>
              <span class="subscription-value-compact">${autoRenewal ? 'Enabled' : 'Disabled'}</span>
            </div>
            <div class="subscription-item-compact">
              <span class="subscription-label-compact">Status</span>
              <span class="subscription-value-compact">${onHold ? 'On Hold' : 'Active'}</span>
            </div>
          </div>
        </div>
        ` : ''}
      </div>
    `;
  }

  /**
   * Gets all PDF styles as a string (combines all SCSS files)
   */
  private getPDFStyles(): string {
    return `
      @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
      @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
      
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        color-adjust: exact !important;
      }
      
      @page {
        margin: 15mm;
        size: A4 portrait;
      }
      
      .pdf-template-container {
        background: white;
        font-family: 'Poppins', sans-serif;
        padding: 20px;
        width: 100%;
        box-sizing: border-box;
      }
      
      .report-header {
        margin-bottom: 24px;
        padding-bottom: 16px;
        border-bottom: 2px solid #E5E7EB;
      }
      .report-title {
        font-family: 'Poppins', sans-serif;
        font-size: 28px;
        font-weight: 600;
        color: #101828;
        margin: 0 0 8px 0;
      }
      .report-subtitle {
        font-family: 'Poppins', sans-serif;
        font-size: 14px;
        color: #6B7280;
        margin: 0;
      }
      
      .total-count-section {
        margin: 24px 0;
        padding: 16px;
        background: #F9FAFB;
        border-radius: 12px;
        border: 1px solid #E5E7EB;
      }
      .total-count-section h2 {
        font-family: 'Poppins', sans-serif;
        font-size: 18px;
        font-weight: 600;
        color: #101828;
        margin: 0;
      }
      
      .company-group-section {
        margin-bottom: 48px;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .company-name-header {
        margin: 32px 0 24px 0;
        padding-bottom: 16px;
        border-bottom: 3px solid #101828;
        page-break-after: avoid !important;
        break-after: avoid !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .company-name-title {
        font-family: 'Poppins', sans-serif;
        font-size: 32px;
        font-weight: 700;
        color: #101828;
        margin: 0;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      
      .company-details-section {
        margin: 24px 0;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-before: avoid !important;
        break-before: avoid !important;
      }
      .section-heading {
        font-family: 'Poppins', sans-serif;
        font-size: 18px;
        font-weight: 600;
        color: #101828;
        margin: 0 0 12px 0;
        padding-bottom: 8px;
        border-bottom: 2px solid #E5E7EB;
        page-break-after: avoid !important;
        break-after: avoid !important;
      }
      
      .pdf-simple-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 16px;
        border: 1px solid #E5E7EB;
        background: #FFFFFF;
        font-family: 'Poppins', sans-serif;
      }
      .pdf-simple-table tr {
        border-bottom: 1px solid #E5E7EB;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .pdf-simple-table thead {
        display: table-header-group;
        background: #F9FAFB;
      }
      .pdf-simple-table thead th {
        font-family: 'Poppins', sans-serif;
        font-weight: 700;
        text-align: left;
        padding: 12px 16px;
        border-bottom: 2px solid #E5E7EB;
        font-size: 13px;
        text-transform: uppercase;
        color: #374151;
        letter-spacing: 0.5px;
      }
      .pdf-simple-table tbody tr:nth-child(even) {
        background: #FAFBFC;
      }
      .pdf-simple-table td {
        padding: 12px 16px;
        vertical-align: middle;
        border-right: 1px solid #F3F4F6;
        font-family: 'Poppins', sans-serif;
      }
      .pdf-simple-table td:last-child {
        border-right: none;
      }
      .table-label {
        font-weight: 600;
        color: #374151;
        font-size: 14px;
        width: 40%;
        background: #FAFBFC;
        text-transform: capitalize;
      }
      .table-value {
        font-weight: 700;
        color: #101828;
        font-size: 16px;
        text-align: right;
      }
      .table-value.active { color: #22BD52; }
      .table-value.completed { color: #059669; }
      .table-value.scheduled { color: #0284C7; }
      .table-value.cancelled { color: #DC2626; }
      .table-value.rejected { color: #DC2626; }
      .table-value.inprogress { color: #F59E0B; }
      .table-value.shortlisted { color: #22BD52; }
      .table-value.used { color: #22BD52; }
      .table-value.remaining { color: #059669; }
      .table-value.warning { color: #F59E0B; }
      .table-value.small { font-size: 11px; color: #6B7280; }
      .table-value.status-active { color: #22BD52; }
      .table-value.status-inactive { color: #DC2626; }
      
      .pdf-no-break {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .pdf-break-before {
        page-break-before: always !important;
        break-before: page !important;
        -webkit-page-break-before: always !important;
      }
      .pdf-keep-together {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-after: avoid !important;
        break-after: avoid !important;
      }
      .pdf-no-break-after {
        page-break-after: avoid !important;
        break-after: avoid !important;
      }
      .pdf-no-break-before {
        page-break-before: avoid !important;
        break-before: avoid !important;
      }
      .pdf-page-break-marker {
        display: block;
        page-break-before: always !important;
        break-before: page !important;
        height: 1px;
        width: 100%;
        margin: 0;
        padding: 0;
        visibility: hidden;
      }
      
      .statistics-container {
        display: flex;
        flex-direction: column;
        gap: 0;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .statistics-section {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        margin-bottom: 8px;
        padding: 0;
      }
      .statistics-section.interview-subsection {
        margin-bottom: 8px;
        margin-top: 0;
      }
      .company-name-section {
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 2px solid #E5E7EB;
      }
      .company-name-section .company-name-title {
        font-family: 'Poppins', sans-serif;
        font-size: 22px;
        font-weight: 600;
        color: #101828;
        margin: 0;
      }
      
      .financial-container {
        display: flex;
        flex-direction: column;
        gap: 24px;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .credits-section {
        margin-bottom: 24px;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .progress-simple {
        margin-top: 16px;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .progress-bar-simple {
        width: 100%;
        height: 12px;
        background-color: #E5E7EB;
        border-radius: 6px;
        overflow: hidden;
        margin-bottom: 8px;
      }
      .progress-fill-simple {
        height: 100%;
        background: linear-gradient(90deg, #22BD52 0%, #1EA84A 100%);
        border-radius: 6px;
      }
      .progress-labels-simple {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: #6B7280;
        font-weight: 500;
      }
      .credit-usage-section {
        margin-bottom: 24px;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .subscription-section {
        margin-bottom: 24px;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .subscription-compact-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .subscription-item-compact {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 10px 12px;
        background: #F9FAFB;
        border: 1px solid #E5E7EB;
        border-radius: 8px;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .subscription-label-compact {
        font-family: 'Poppins', sans-serif;
        font-size: 11px;
        font-weight: 500;
        color: #6B7280;
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
      .subscription-value-compact {
        font-family: 'Poppins', sans-serif;
        font-size: 14px;
        font-weight: 600;
        color: #101828;
        white-space: nowrap;
      }
      .subscription-value-compact.warning {
        color: #F59E0B;
      }
      
      .company-table-container {
        margin: 24px 0;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .table-title {
        font-family: 'Poppins', sans-serif;
        font-size: 18px;
        font-weight: 600;
        color: #101828;
        margin: 0 0 16px 0;
        padding-bottom: 12px;
        border-bottom: 2px solid #E5E7EB;
      }
      .pdf-table {
        width: 100%;
        border-collapse: collapse;
        background: #FFF;
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid #E5E7EB;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .pdf-table thead {
        background: #F9FAFB;
        display: table-header-group;
      }
      .pdf-table thead th {
        padding: 12px 16px;
        text-align: left;
        font-family: 'Poppins', sans-serif;
        font-size: 12px;
        font-weight: 600;
        color: #374151;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        border-bottom: 2px solid #E5E7EB;
      }
      .pdf-table tbody tr {
        border-bottom: 1px solid #E5E7EB;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .pdf-table tbody tr:last-child {
        border-bottom: none;
      }
      .pdf-table td {
        padding: 12px 16px;
        font-family: 'Poppins', sans-serif;
        font-size: 14px;
        color: #101828;
      }
      .pdf-table .status-active {
        color: #059669;
        font-weight: 500;
      }
      .pdf-table .status-inactive {
        color: #DC2626;
        font-weight: 500;
      }
      
      .profile-summary-card {
        background: #FFF;
        border-radius: 24px;
        border: 1px solid #E5E7EB;
        padding: 24px;
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        gap: 24px;
        margin-bottom: 24px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        page-break-inside: avoid;
      }
      .profile-left-section {
        display: flex;
        flex-direction: column;
        align-items: center;
        flex-shrink: 0;
      }
      .photo-container {
        position: relative;
        width: 120px;
        height: 120px;
      }
      .profile-image {
        width: 120px;
        height: 120px;
        border-radius: 12px;
        overflow: hidden;
        border: 3px solid #E5E7EB;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }
      .profile-image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .profile-right-section {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-width: 0;
      }
      .company-name {
        font-family: 'Poppins', sans-serif;
        font-size: 24px;
        font-weight: 600;
        color: #101828;
        margin: 0;
        line-height: 1.3;
        word-wrap: break-word;
      }
      .company-info {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .info-item {
        display: flex;
        align-items: center;
        gap: 8px;
        font-family: 'Poppins', sans-serif;
        font-size: 14px;
        color: #6B7280;
      }
      .info-icon {
        font-size: 20px;
        color: #22BD52;
        flex-shrink: 0;
      }
      .info-text {
        word-wrap: break-word;
        overflow-wrap: break-word;
      }
    `;
  }

  /**
   * Escapes HTML to prevent XSS
   */
  private escapeHtml(text: string | number | null | undefined): string {
    if (text === null || text === undefined) return '';
    const str = String(text);
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return str.replace(/[&<>"']/g, (m) => map[m]);
  }

  /**
   * Formats date (same logic as component)
   */
  private formatDate(date: string | Date | null | undefined): string {
    if (!date) {
      return 'N/A';
    }
    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      if (isNaN(dateObj.getTime())) {
        return 'N/A';
      }
      return dateObj.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'N/A';
    }
  }

  /**
   * Adds a cover page to the merged PDF with useful information
   */
  private async addCoverPage(
    pdf: any, 
    totalParts: number, 
    reportData?: any, 
    payload?: any,
    pageWidth: number = 210,
    pageHeight: number = 297,
    margin: number = 10
  ): Promise<void> {
    // Dynamically import autoTable for table generation
    const autoTableModule = await import('jspdf-autotable');
    const autoTable = autoTableModule.default || autoTableModule;
    const reportTitle = payload?.reportType === 'CompanySummary' 
      ? 'Company Summary Report' 
      : 'Company Expenditure Report';
    
    const timeInterval = payload?.timeInterval || 'N/A';
    const totalCompanies = reportData?.totalCompanyCount || reportData?.companies?.length || 0;
    const generatedDate = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const generatedTime = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });

    // Enhanced Title Section
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(32);
    pdf.setTextColor(16, 24, 40); // #101828
    
    // Title - positioned higher for better balance
    const titleY = 60;
    pdf.text(reportTitle, pageWidth / 2, titleY, { align: 'center' });
    
    // Subtitle with improved styling
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(107, 114, 128); // #6B7280
    pdf.text('Comprehensive Report Document', pageWidth / 2, titleY + 12, { align: 'center' });
    
    // Enhanced Divider line
    pdf.setDrawColor(229, 231, 235); // #E5E7EB
    pdf.setLineWidth(1);
    pdf.line(margin + 5, titleY + 22, pageWidth - margin - 5, titleY + 22);
    
    // Report Details Section with improved spacing
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(16, 24, 40);
    const detailsY = titleY + 38;
    pdf.text('Report Details', margin + 5, detailsY);
    
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(55, 65, 81); // #374151
    pdf.setFontSize(11);
    let currentY = detailsY + 12;
    
    // Time Interval
    pdf.setFont('helvetica', 'bold');
    pdf.text('Time Interval:', margin + 5, currentY);
    pdf.setFont('helvetica', 'normal');
    pdf.text(timeInterval, margin + 52, currentY);
    currentY += 10;
    
    // Total Companies
    pdf.setFont('helvetica', 'bold');
    pdf.text('Total Companies:', margin + 5, currentY);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(totalCompanies), margin + 52, currentY);
    currentY += 10;
    
    // Total Parts
    pdf.setFont('helvetica', 'bold');
    pdf.text('Report Parts:', margin + 5, currentY);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`${totalParts} part(s)`, margin + 52, currentY);
    currentY += 12;
    
    // Part numbers with date intervals in a table
    if (totalParts > 1 && payload?.startDate && payload?.endDate) {
      try {
        const start = new Date(payload.startDate);
        const end = new Date(payload.endDate);
        const startFormatted = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const endFormatted = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const dateInterval = `${startFormatted} - ${endFormatted}`;
        
        // Prepare table data
        const tableData: string[][] = [];
        for (let partNum = 1; partNum <= totalParts; partNum++) {
          tableData.push([`Part ${partNum}`, dateInterval]);
        }
        
        // Create table using autoTable
        autoTable(pdf, {
          startY: currentY,
          head: [['Part', 'Time Interval']],
          body: tableData,
          theme: 'striped',
          headStyles: {
            fillColor: [16, 24, 40], // #101828
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 11,
            halign: 'left'
          },
          bodyStyles: {
            textColor: [55, 65, 81], // #374151
            fontSize: 10,
            halign: 'left'
          },
          columnStyles: {
            0: { cellWidth: 40 },
            1: { cellWidth: 140 }
          },
          margin: { left: margin + 5, right: margin + 5 },
          styles: {
            lineColor: [229, 231, 235], // #E5E7EB
            lineWidth: 0.5
          },
          alternateRowStyles: {
            fillColor: [249, 250, 251] // #F9FAFB
          }
        });
        
        // Get the final Y position after table
        const finalY = (pdf as any).lastAutoTable.finalY || currentY;
        currentY = finalY + 10;
      } catch (error) {
        console.warn('Error creating parts table:', error);
        // Fallback to simple text if table fails
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        const start = new Date(payload.startDate);
        const end = new Date(payload.endDate);
        const startFormatted = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const endFormatted = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const dateInterval = `${startFormatted} - ${endFormatted}`;
        for (let partNum = 1; partNum <= totalParts; partNum++) {
          pdf.text(`Part ${partNum}: ${dateInterval}`, margin + 15, currentY);
          currentY += 6;
        }
      }
    }
    
    // Generated Date
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Generated On:', margin + 5, currentY);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`${generatedDate} at ${generatedTime}`, margin + 52, currentY);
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
      // Don't include trailing spacers that might cause blank pages
      ignoreElements: (element: Element) => {
        // Ignore page break spacers that are at the very end of content
        if (element.classList.contains('pdf-page-break-spacer')) {
          const rect = element.getBoundingClientRect();
          const container = element.closest('.pdf-template-container');
          if (container) {
            const containerRect = container.getBoundingClientRect();
            const elementBottom = rect.bottom - containerRect.top;
            const containerHeight = (container as HTMLElement).scrollHeight;
            // If spacer is in the last 2% of content, ignore it to prevent blank page
            if (containerHeight - elementBottom < containerHeight * 0.02) {
              return true;
            }
          }
        }
        return false;
      }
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
          
          // Re-apply intelligent page breaks in cloned document
          // The cloned document needs page breaks re-applied since html2canvas creates a new DOM
          const clonedContainer = clonedDoc.querySelector('.pdf-template-container') as HTMLElement;
          if (clonedContainer) {
            const companyElements = clonedContainer.querySelectorAll('.company-group-section').length;
            if (companyElements <= 50) {
              // Apply intelligent page breaks for smaller datasets
              this.applyIntelligentPageBreaks(clonedContainer);
            } else {
              console.log(`Skipping intelligent page breaks in clone for large dataset (${companyElements} companies)`);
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
