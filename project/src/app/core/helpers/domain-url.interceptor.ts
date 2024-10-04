import { HttpInterceptorFn } from '@angular/common/http';


export const domainUrlInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req);
};
