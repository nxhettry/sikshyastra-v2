import { Request, Response } from "express";
import { installmentService } from "./installment.service";
import { creditNoteService } from "./credit-note.service";
import { issueCreditNoteSchema } from "./credit-note.dto";
import { feeRefundService } from "./fee-refund.service";
import { refundAdvanceSchema } from "./fee-refund.dto";
import { param, parseBody, queryString, respond } from "./http-response";

/** A student's installment schedule, credit notes and refunds. */
class StudentFeeController {
  listInstallments(req: Request, res: Response) {
    return respond(res, () => installmentService.listForStudent(param(req, "studentId")));
  }

  listOverdue(req: Request, res: Response) {
    return respond(res, () => installmentService.listOverdue({ classId: queryString(req, "classId") }));
  }

  listCreditNotes(req: Request, res: Response) {
    return respond(res, () => creditNoteService.listForStudent(param(req, "studentId")));
  }

  listCreditable(req: Request, res: Response) {
    return respond(res, () => creditNoteService.listCreditable(param(req, "studentId")));
  }

  issueCreditNote(req: Request, res: Response) {
    const data = parseBody(req, res, issueCreditNoteSchema);
    if (!data) return;
    return respond(res, () => creditNoteService.issueManual(param(req, "studentId"), data, req.auth!.userId), 201);
  }

  listRefunds(req: Request, res: Response) {
    return respond(res, () => feeRefundService.listForStudent(param(req, "studentId")));
  }

  refundAdvance(req: Request, res: Response) {
    const data = parseBody(req, res, refundAdvanceSchema);
    if (!data) return;
    return respond(res, () => feeRefundService.refundAdvance(param(req, "studentId"), data, req.auth!.userId), 201);
  }
}

export const studentFeeController = new StudentFeeController();
