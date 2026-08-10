import frigateImg from '../assets/game/frigate.png';
import krakenImg from '../assets/game/kraken.png';
import treasureImg from '../assets/game/treasure.png';
import { PieceType } from '../game/types';

export const PIECE_IMG: Record<PieceType, string> = {
  [PieceType.Frigate]: frigateImg,
  [PieceType.Kraken]: krakenImg,
  [PieceType.Treasure]: treasureImg,
};

export const PIECE_NAME: Record<PieceType, string> = {
  [PieceType.Frigate]: '护卫船',
  [PieceType.Kraken]: '海怪触手',
  [PieceType.Treasure]: '宝船',
};
