import { IsNotEmpty, IsString } from 'class-validator';

export class ClusterKeyParamsDto {
  @IsString()
  @IsNotEmpty()
  public clusterKey: string;
}
