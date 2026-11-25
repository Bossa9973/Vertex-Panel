<?php

namespace Convoy\Exceptions\Repository\Proxmox;

use Illuminate\Http\Client\Response;
use Illuminate\Http\Client\RequestException;
use Convoy\Exceptions\Repository\RepositoryException;

class ProxmoxConnectionException extends RepositoryException
{
    protected ?Response $response = null;
    protected ?RequestException $requestException = null;

    public function __construct(Response $response, RequestException $exception)
    {
        $this->response = $response;
        $this->requestException = $exception;

        parent::__construct(
            $response->reason() . PHP_EOL . $exception->getMessage() . PHP_EOL . $exception->getTraceAsString(),
            $exception->getCode(),
            $exception
        );
    }

    public function getResponse(): ?Response
    {
        return $this->response;
    }

    public function getRequestException(): ?RequestException
    {
        return $this->requestException;
    }
}

