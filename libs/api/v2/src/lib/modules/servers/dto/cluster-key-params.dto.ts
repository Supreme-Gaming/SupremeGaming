import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class ClusterKeyParamsDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^[^:]+$/, { message: 'clusterKey cannot contain :' })
  public clusterKey: string;
}
