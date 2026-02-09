import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs/operators';

let pendingRequestCount = 0;

function notifyRequestCount(): void {
  if (typeof window !== 'undefined') {
    (window as any).__apiRequestCount = pendingRequestCount;
    if (pendingRequestCount === 0) {
      window.dispatchEvent(new CustomEvent('apiRequestsComplete'));
    }
  }
}

export const apiRequestCountInterceptor: HttpInterceptorFn = (req, next) => {
  if (typeof window !== 'undefined') {
    pendingRequestCount++;
    notifyRequestCount();
  }
  return next(req).pipe(
    finalize(() => {
      if (typeof window !== 'undefined') {
        pendingRequestCount = Math.max(0, pendingRequestCount - 1);
        notifyRequestCount();
      }
    })
  );
};
