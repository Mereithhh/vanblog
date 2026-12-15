export interface PowChallenge {
  salt: string;
  challenge: string;
  max: number;
  expires: number;
  signature: string;
}

export interface PowService {
  issue(): Promise<PowChallenge>;
  consume(proof: unknown): Promise<boolean>;
}
