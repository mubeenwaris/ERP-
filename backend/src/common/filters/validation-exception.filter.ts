import { ExceptionFilter, Catch, ArgumentsHost, BadRequestException } from '@nestjs/common';
import { Response } from 'express';

@Catch(BadRequestException)
export class ValidationExceptionFilter implements ExceptionFilter {
  catch(exception: BadRequestException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();
    const status = exception.getStatus();

    const errorResponse = exception.getResponse() as any;
    
    console.log('Validation error caught:', {
      message: exception.message,
      status,
      url: request.url,
      method: request.method,
      validationErrors: errorResponse?.message || errorResponse,
    });

    // Log detailed validation errors if available
    if (Array.isArray(errorResponse?.message)) {
      console.log('Detailed validation errors:');
      errorResponse.message.forEach((err: any, index: number) => {
        console.log(`  ${index + 1}. ${JSON.stringify(err)}`);
      });
    }
    
    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: exception.message,
      details: errorResponse,
      validationErrors: Array.isArray(errorResponse?.message) ? errorResponse.message : errorResponse,
    });
  }
}
