import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';


export const domainUrlInterceptor: HttpInterceptorFn = (req, next) => {
  // if(typeof window !== 'undefined') {
  //   const baseUrl = window.location.origin;
  //   // const{ url: endPoint} = environment;
  //   const clonedReq = req.clone({ url: `${baseUrl}/api${req.url.split('api')[1]}` });
  //   return next(clonedReq);
  // }
  return next(req);
};
