import { create } from "zustand";
import { PostType } from "@/types";

/**
 * 게시글 작성 플로우 UI 상태를 관리하는 Zustand 스토어입니다.
 *
 * @author jikwon
 */

type WriteFlowProps = {
  /** 임시저장 모달 표시 여부 */
  tempModalShown: boolean;
  /** 임시저장 모달 표시 여부 설정 */
  setTempModalShown: (v: boolean) => void;
  /** 작성 가이드 팝업 표시 여부 */
  showManualPopup: boolean;
  /** 작성 가이드 팝업 표시 여부 설정 */
  setShowManualPopup: (v: boolean) => void;
  /**
   * 이번 작성 플로우에서 `post_start`를 보낸 게시글 유형.
   * 위치 선택 화면에 다녀와 작성 화면이 다시 마운트돼도 중복으로 보내지 않기 위해 둡니다.
   * 글쓰기 레이아웃이 내려갈 때 `null`로 되돌립니다.
   */
  postStartType: PostType | null;
  /** `post_start`를 보낸 게시글 유형 설정 */
  setPostStartType: (v: PostType | null) => void;
  /** 작성 플로우 상태 초기화 */
  resetWriteFlow: () => void;
};

export const useWriteFlowStore = create<WriteFlowProps>((set) => ({
  tempModalShown: false,
  setTempModalShown: (v) => set({ tempModalShown: v }),
  showManualPopup: false,
  setShowManualPopup: (v) => set({ showManualPopup: v }),
  postStartType: null,
  setPostStartType: (v) => set({ postStartType: v }),
  resetWriteFlow: () => set({ tempModalShown: false }),
}));
