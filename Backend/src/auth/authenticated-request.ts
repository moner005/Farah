import { Request } from 'express';
import { PublicAccount } from './account.dto';

export interface AuthenticatedRequest extends Request {
  currentAccount: PublicAccount;
}
